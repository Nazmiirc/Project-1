import { NextResponse } from "next/server";
import { requireRole } from "@/lib/guards";
import { db } from "@/lib/db";
import { systemSettings } from "@/lib/db/schema";
import { getSystemSettings } from "@/lib/settings";
import { settingsSchema } from "@/lib/validators/admin";

export async function GET() {
  const authResult = await requireRole(["super_admin"]);
  if (authResult.error) return authResult.error;

  const settings = await getSystemSettings();
  return NextResponse.json(settings);
}

export async function PATCH(request) {
  const authResult = await requireRole(["super_admin"]);
  if (authResult.error) return authResult.error;

  const { user: actor } = authResult;

  try {
    const body = await request.json();
    const parsed = settingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Pengaturan tidak valid." },
        { status: 400 }
      );
    }

    const entries = Object.entries(parsed.data).filter(([, v]) => v !== undefined);
    const now = new Date();

    for (const [key, val] of entries) {
      await db
        .insert(systemSettings)
        .values({
          key,
          value: String(val),
          updatedBy: actor.id,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: systemSettings.key,
          set: {
            value: String(val),
            updatedBy: actor.id,
            updatedAt: now,
          },
        });
    }

    const updated = await getSystemSettings();
    return NextResponse.json(updated);
  } catch (err) {
    console.error("Settings update error:", err);
    return NextResponse.json({ error: "Gagal menyimpan pengaturan." }, { status: 500 });
  }
}
