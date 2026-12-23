import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { requireAuth } from "@/lib/guards";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { profileUpdateSchema } from "@/lib/validators/admin";
import { getSignedPhotoUrl } from "@/lib/r2";

async function resolveImageUrl(image) {
  if (!image) return null;
  if (/^https?:\/\//i.test(image) || image.startsWith("data:")) return image;
  try {
    return await getSignedPhotoUrl(image, 600);
  } catch (err) {
    console.error("Profile image resolve error:", err);
    return null;
  }
}

export async function GET() {
  const authResult = await requireAuth();
  if (authResult.error) return authResult.error;

  const [user] = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      nip: users.nip,
      role: users.role,
      bio: users.bio,
      image: users.image,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(eq(users.id, authResult.user.id))
    .limit(1);

  if (!user) {
    return NextResponse.json({ error: "Profil tidak ditemukan." }, { status: 404 });
  }

  return NextResponse.json({
    user: { ...user, imageUrl: await resolveImageUrl(user.image) },
  });
}

export async function PATCH(request) {
  const authResult = await requireAuth();
  if (authResult.error) return authResult.error;

  const body = await request.json().catch(() => null);
  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Input tidak valid." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  if (data.bio === undefined) {
    return NextResponse.json({ error: "Tidak ada data bio yang dikirim." }, { status: 400 });
  }

  const [updated] = await db
    .update(users)
    .set({ bio: data.bio, updatedAt: new Date() })
    .where(eq(users.id, authResult.user.id))
    .returning({ id: users.id, name: users.name, bio: users.bio, image: users.image });

  if (!updated) {
    return NextResponse.json({ error: "Profil tidak ditemukan." }, { status: 404 });
  }

  return NextResponse.json({
    user: {
      id: updated.id,
      name: updated.name,
      bio: updated.bio,
      image: updated.image,
      imageUrl: await resolveImageUrl(updated.image),
    },
  });
}