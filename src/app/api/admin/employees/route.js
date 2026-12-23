import { NextResponse } from "next/server";
import { and, asc, eq, ilike, or } from "drizzle-orm";
import { requireRole } from "@/lib/guards";
import { getAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { buildings, divisions, groups, users } from "@/lib/db/schema";
import { createEmployeeSchema } from "@/lib/validators/admin";

export async function GET(request) {
  const authResult = await requireRole(["admin", "super_admin"]);
  if (authResult.error) return authResult.error;

  const { searchParams } = new URL(request.url);
  const buildingId = searchParams.get("building_id");
  const divisionId = searchParams.get("division_id");
  const groupId = searchParams.get("group_id");
  const isActive = searchParams.get("is_active");
  const q = searchParams.get("q")?.trim();

  const conditions = [];
  if (buildingId) conditions.push(eq(users.buildingId, Number(buildingId)));
  if (divisionId) conditions.push(eq(users.divisionId, Number(divisionId)));
  if (groupId) conditions.push(eq(users.groupId, Number(groupId)));
  if (isActive === "true" || isActive === "false") {
    conditions.push(eq(users.isActive, isActive === "true"));
  }
  if (q) {
    conditions.push(
      or(ilike(users.name, `%${q}%`), ilike(users.nip, `%${q}%`), ilike(users.email, `%${q}%`))
    );
  }

  const rows = await db
    .select({
      id: users.id,
      nip: users.nip,
      name: users.name,
      email: users.email,
      role: users.role,
      buildingId: users.buildingId,
      divisionId: users.divisionId,
      groupId: users.groupId,
      workDurationMinutes: users.workDurationMinutes,
      isActive: users.isActive,
      createdAt: users.createdAt,
      buildingName: buildings.name,
      divisionName: divisions.name,
      groupName: groups.name,
    })
    .from(users)
    .leftJoin(buildings, eq(users.buildingId, buildings.id))
    .leftJoin(divisions, eq(users.divisionId, divisions.id))
    .leftJoin(groups, eq(users.groupId, groups.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(asc(users.name));

  return NextResponse.json({ data: rows });
}

export async function POST(request) {
  const authResult = await requireRole(["admin", "super_admin"]);
  if (authResult.error) return authResult.error;

  try {
    const body = await request.json();
    const parsed = createEmployeeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data karyawan tidak valid." },
        { status: 400 }
      );
    }

    const data = parsed.data;

    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(or(eq(users.nip, data.nip), eq(users.email, data.email)))
      .limit(1);

    if (existing.length > 0) {
      return NextResponse.json(
        { error: "NIP atau Email sudah terdaftar." },
        { status: 409 }
      );
    }

    const created = await getAuth().api.signUpEmail({
      body: {
        name: data.name,
        email: data.email,
        password: data.password,
        username: data.nip,
        nip: data.nip,
        role: "employee",
        buildingId: data.building_id ?? undefined,
        divisionId: data.division_id ?? undefined,
        groupId: data.group_id ?? undefined,
        workDurationMinutes: data.work_duration_minutes,
        isActive: true,
      },
    });

    return NextResponse.json({ user: created.user }, { status: 201 });
  } catch (err) {
    console.error("Create employee error:", err);
    return NextResponse.json(
      { error: err?.message || "Gagal menambahkan karyawan." },
      { status: 500 }
    );
  }
}
