import { NextResponse } from "next/server";
import { asc } from "drizzle-orm";
import { requireRole } from "@/lib/guards";
import { db } from "@/lib/db";
import { jobRoles } from "@/lib/db/schema";

export async function GET() {
  const authResult = await requireRole(["admin", "super_admin"]);
  if (authResult.error) return authResult.error;

  const roles = await db.select().from(jobRoles).orderBy(asc(jobRoles.name));
  return NextResponse.json({ roles });
}
