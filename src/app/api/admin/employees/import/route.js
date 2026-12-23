import { NextResponse } from "next/server";
import readXlsxFile from "read-excel-file/node";
import { eq, or } from "drizzle-orm";
import { requireRole } from "@/lib/guards";
import { getAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { buildings, divisions, groups, users } from "@/lib/db/schema";

function parseCsvRows(text) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.split(",").map((cell) => cell.trim().replace(/^"|"$/g, "")));
}

export async function POST(request) {
  const authResult = await requireRole(["admin", "super_admin"]);
  if (authResult.error) return authResult.error;

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: "File Excel (.xlsx) atau CSV wajib diunggah." }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const fileName = (file.name || "").toLowerCase();

    let rawRows;
    if (fileName.endsWith(".csv")) {
      rawRows = parseCsvRows(buffer.toString("utf-8"));
    } else {
      rawRows = await readXlsxFile(buffer);
    }

    if (!rawRows || rawRows.length < 2) {
      return NextResponse.json(
        { error: "File kosong atau hanya berisi header." },
        { status: 400 }
      );
    }

    const headers = rawRows[0].map((h) => String(h || "").trim().toLowerCase());
    const idx = {
      nip: headers.indexOf("nip"),
      name: headers.indexOf("name"),
      email: headers.indexOf("email"),
      password: headers.indexOf("password"),
      building: headers.indexOf("building"),
      division: headers.indexOf("division"),
      group: headers.indexOf("group"),
      workDuration: headers.indexOf("work_duration_minutes"),
    };

    if (idx.nip === -1 || idx.name === -1 || idx.email === -1) {
      return NextResponse.json(
        { error: "Header wajib minimal: nip, name, email." },
        { status: 400 }
      );
    }

    const allBuildings = await db.select().from(buildings);
    const allDivisions = await db.select().from(divisions);
    const allGroups = await db.select().from(groups);

    const bMap = new Map(allBuildings.map((b) => [b.name.toLowerCase(), b.id]));
    const dMap = new Map(allDivisions.map((d) => [d.name.toLowerCase(), d.id]));
    const gMap = new Map(allGroups.map((g) => [g.name.toLowerCase(), g.id]));

    let successCount = 0;
    const errors = [];

    for (let i = 1; i < rawRows.length; i++) {
      const row = rawRows[i];
      const rowNum = i + 1;
      const nip = String(row[idx.nip] || "").trim();
      const name = String(row[idx.name] || "").trim();
      const email = String(row[idx.email] || "").trim().toLowerCase();
      const password =
        idx.password !== -1 && row[idx.password]
          ? String(row[idx.password]).trim()
          : "Absensi123!";
      const buildingName = idx.building !== -1 ? String(row[idx.building] || "").trim().toLowerCase() : "";
      const divisionName = idx.division !== -1 ? String(row[idx.division] || "").trim().toLowerCase() : "";
      const groupName = idx.group !== -1 ? String(row[idx.group] || "").trim().toLowerCase() : "";
      const workDurationMinutes =
        idx.workDuration !== -1 && Number(row[idx.workDuration]) >= 60
          ? Number(row[idx.workDuration])
          : 540;

      if (!nip || !name || !email) {
        errors.push({ row: rowNum, error: "NIP, nama, atau email kosong." });
        continue;
      }

      const [dup] = await db
        .select({ id: users.id })
        .from(users)
        .where(or(eq(users.nip, nip), eq(users.email, email)))
        .limit(1);

      if (dup) {
        errors.push({ row: rowNum, nip, error: "NIP atau email sudah terdaftar." });
        continue;
      }

      try {
        await getAuth().api.signUpEmail({
          body: {
            name,
            email,
            password,
            username: nip,
            nip,
            role: "employee",
            buildingId: bMap.get(buildingName) ?? undefined,
            divisionId: dMap.get(divisionName) ?? undefined,
            groupId: gMap.get(groupName) ?? undefined,
            workDurationMinutes,
            isActive: true,
          },
        });
        successCount += 1;
      } catch (e) {
        errors.push({ row: rowNum, nip, error: e?.message || "Gagal membuat akun." });
      }
    }

    return NextResponse.json({
      total_rows: rawRows.length - 1,
      success_count: successCount,
      failed_count: errors.length,
      errors,
    });
  } catch (err) {
    console.error("Bulk import error:", err);
    return NextResponse.json({ error: "Gagal memproses file impor." }, { status: 500 });
  }
}
