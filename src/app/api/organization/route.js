import { NextResponse } from "next/server";
import { asc } from "drizzle-orm";
import { requireRole } from "@/lib/guards";
import { db } from "@/lib/db";
import { buildings, divisions, groups } from "@/lib/db/schema";

export async function GET() {
  const authResult = await requireRole(["admin", "super_admin"]);
  if (authResult.error) return authResult.error;

  const [bList, dList, gList] = await Promise.all([
    db.select({ id: buildings.id, name: buildings.name, qrEnabled: buildings.qrEnabled }).from(buildings).orderBy(asc(buildings.name)),
    db.select().from(divisions).orderBy(asc(divisions.name)),
    db.select().from(groups).orderBy(asc(groups.name)),
  ]);

  return NextResponse.json({ buildings: bList, divisions: dList, groups: gList });
}
