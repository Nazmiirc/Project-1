import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { requireRole } from "@/lib/guards";
import { db } from "@/lib/db";
import { divisions, groups } from "@/lib/db/schema";
import { groupSchema } from "@/lib/validators/admin";

export async function GET() {
  const authResult = await requireRole(["super_admin"]);
  if (authResult.error) return authResult.error;

  const rows = await db
    .select({
      id: groups.id,
      name: groups.name,
      divisionId: groups.divisionId,
      divisionName: divisions.name,
    })
    .from(groups)
    .leftJoin(divisions, eq(groups.divisionId, divisions.id))
    .orderBy(asc(groups.name));

  return NextResponse.json({ data: rows });
}

export async function POST(request) {
  const authResult = await requireRole(["super_admin"]);
  if (authResult.error) return authResult.error;

  const body = await request.json();
  const parsed = groupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Data group tidak valid." }, { status: 400 });
  }

  const [created] = await db
    .insert(groups)
    .values({ divisionId: parsed.data.division_id, name: parsed.data.name })
    .returning();

  return NextResponse.json({ group: created }, { status: 201 });
}
