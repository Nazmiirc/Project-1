import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { requireAuth } from "@/lib/guards";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { deletePrivatePhoto, getSignedPhotoUrl, uploadPrivatePhoto } from "@/lib/r2";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
]);

function isSupportedType(buffer, contentType) {
  if (contentType === "image/jpeg") return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (contentType === "image/png") {
    return buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  }
  if (contentType === "image/webp") {
    return (
      buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46 &&
      buffer[8] === 0x57 && buffer[9] === 0x45 && buffer[10] === 0x42 && buffer[11] === 0x50
    );
  }
  return false;
}

export async function POST(request) {
  const authResult = await requireAuth();
  if (authResult.error) return authResult.error;

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File) || typeof file.size !== "number") {
    return NextResponse.json({ error: "File gambar wajib diisi." }, { status: 400 });
  }

  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "Ukuran foto maksimal 5 MB." }, { status: 413 });
  }

  const contentType = file.type;
  const extension = ALLOWED.get(contentType);
  if (!extension) {
    return NextResponse.json({ error: "Format foto harus JPG, PNG, atau WebP." }, { status: 415 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!isSupportedType(buffer, contentType)) {
    return NextResponse.json({ error: "Isi file bukan gambar yang valid." }, { status: 415 });
  }

  const key = `profiles/${authResult.user.id}/${Date.now()}.${extension}`;

  try {
    await uploadPrivatePhoto(key, buffer, contentType);

    const [current] = await db
      .select({ image: users.image })
      .from(users)
      .where(eq(users.id, authResult.user.id))
      .limit(1);

    if (current?.image && current.image !== key && current.image.startsWith("profiles/")) {
      await deletePrivatePhoto(current.image).catch(() => {});
    }

    await db
      .update(users)
      .set({ image: key, updatedAt: new Date() })
      .where(eq(users.id, authResult.user.id));

    let imageUrl = null;
    try {
      imageUrl = await getSignedPhotoUrl(key, 600);
    } catch (err) {
      console.error("Profile image URL error:", err);
    }

    return NextResponse.json({ image: key, imageUrl });
  } catch (err) {
    console.error("Upload profile photo error:", err);
    return NextResponse.json(
      { error: "Gagal mengunggah foto profil. Coba lagi." },
      { status: 500 }
    );
  }
}