import { NextResponse } from "next/server";
import { asc } from "drizzle-orm";
import { requireRole } from "@/lib/guards";
import { db } from "@/lib/db";
import { jobRoles } from "@/lib/db/schema";
import { jobRoleSchema } from "@/lib/validators/admin";

export async function GET() {
  const authResult = await requireRole(["super_admin"]);
  if (authResult.error) return authResult.error;

  const rows = await db.select().from(jobRoles).orderBy(asc(jobRoles.name));
  return NextResponse.json({ data: rows });
}

export async function POST(request) {
  const authResult = await requireRole(["super_admin"]);
  if (authResult.error) return authResult.error;

  try {
    const body = await request.json();
    const parsed = jobRoleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data role tidak valid." },
        { status: 400 }
      );
    }

    const [created] = await db
      .insert(jobRoles)
      .values({ name: parsed.data.name })
      .returning();

    return NextResponse.json({ role: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Gagal membuat role." },
      { status: 400 }
    );
  }
}
