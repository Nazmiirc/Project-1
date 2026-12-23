import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { requireRole } from "@/lib/guards";
import { db } from "@/lib/db";
import { buildings, divisions } from "@/lib/db/schema";
import { divisionSchema } from "@/lib/validators/admin";

export async function GET() {
  const authResult = await requireRole(["super_admin"]);
  if (authResult.error) return authResult.error;

  const rows = await db
    .select({
      id: divisions.id,
      name: divisions.name,
      buildingId: divisions.buildingId,
      buildingName: buildings.name,
    })
    .from(divisions)
    .leftJoin(buildings, eq(divisions.buildingId, buildings.id))
    .orderBy(asc(divisions.name));

  return NextResponse.json({ data: rows });
}

export async function POST(request) {
  const authResult = await requireRole(["super_admin"]);
  if (authResult.error) return authResult.error;

  const body = await request.json();
  const parsed = divisionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Data divisi tidak valid." }, { status: 400 });
  }

  const [created] = await db
    .insert(divisions)
    .values({ buildingId: parsed.data.building_id, name: parsed.data.name })
    .returning();

  return NextResponse.json({ division: created }, { status: 201 });
}
