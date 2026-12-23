import { eq } from "drizzle-orm";
import { getDb, getPool } from "../src/lib/db/index.js";
import { buildings, divisions, groups, systemSettings, users } from "../src/lib/db/schema.js";
import { getAuth } from "../src/lib/auth.js";
import { generateQrSecret } from "../src/lib/totp.js";
import { DEFAULT_SETTINGS } from "../src/lib/settings.js";

async function seed() {
  const db = getDb();
  console.log("Seeding database...");

  // 1. Seed system_settings
  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    await db
      .insert(systemSettings)
      .values({ key, value })
      .onConflictDoNothing({ target: systemSettings.key });
  }

  // 2. Seed buildings (3 division buildings + Office)
  const buildingDefs = [
    { name: "Gedung A (Divisi 1)", latitude: -6.2, longitude: 106.816666, radiusMeters: 200 },
    { name: "Gedung B (Divisi 2)", latitude: -6.2005, longitude: 106.817, radiusMeters: 200 },
    { name: "Gedung C (Divisi 3)", latitude: -6.201, longitude: 106.8175, radiusMeters: 200 },
    { name: "Area Office", latitude: -6.2002, longitude: 106.8162, radiusMeters: 200 },
  ];

  const buildingMap = new Map();
  for (const b of buildingDefs) {
    let [existing] = await db.select().from(buildings).where(eq(buildings.name, b.name)).limit(1);
    if (!existing) {
      [existing] = await db
        .insert(buildings)
        .values({
          ...b,
          qrEnabled: false,
          qrSecretKey: generateQrSecret(),
          qrRefreshSeconds: 30,
        })
        .returning();
    }
    buildingMap.set(b.name, existing);
  }

  // 3. Seed Divisions & Groups
  const office = buildingMap.get("Area Office");
  const gedungA = buildingMap.get("Gedung A (Divisi 1)");

  let [divOffice] = await db.select().from(divisions).where(eq(divisions.name, "Office")).limit(1);
  if (!divOffice && office) {
    [divOffice] = await db
      .insert(divisions)
      .values({ buildingId: office.id, name: "Office" })
      .returning();
  }

  let [div1] = await db.select().from(divisions).where(eq(divisions.name, "Divisi 1")).limit(1);
  if (!div1 && gedungA) {
    [div1] = await db
      .insert(divisions)
      .values({ buildingId: gedungA.id, name: "Divisi 1" })
      .returning();
  }

  let [groupA] = await db.select().from(groups).where(eq(groups.name, "Group A")).limit(1);
  if (!groupA && div1) {
    [groupA] = await db.insert(groups).values({ divisionId: div1.id, name: "Group A" }).returning();
  }

  // 4. Seed Super Admin & Sample Employee
  const superEmail = "superadmin@perusahaan.co.id";
  const [existingSuper] = await db.select().from(users).where(eq(users.email, superEmail)).limit(1);
  if (!existingSuper) {
    await getAuth().api.signUpEmail({
      body: {
        name: "Super Admin",
        email: superEmail,
        password: "SuperAdmin123!",
        username: "SUPER01",
        nip: "SUPER01",
        role: "super_admin",
        buildingId: office?.id,
        divisionId: divOffice?.id,
        workDurationMinutes: 540,
        isActive: true,
      },
    });
    console.log("Created Super Admin: SUPER01 / superadmin@perusahaan.co.id (pw: SuperAdmin123!)");
  }

  const empEmail = "karyawan1@perusahaan.co.id";
  const [existingEmp] = await db.select().from(users).where(eq(users.email, empEmail)).limit(1);
  if (!existingEmp) {
    await getAuth().api.signUpEmail({
      body: {
        name: "Karyawan Contoh",
        email: empEmail,
        password: "Password123!",
        username: "EMP001",
        nip: "EMP001",
        role: "employee",
        buildingId: gedungA?.id,
        divisionId: div1?.id,
        groupId: groupA?.id,
        workDurationMinutes: 540,
        isActive: true,
      },
    });
    console.log("Created Sample Employee: EMP001 / karyawan1@perusahaan.co.id (pw: Password123!)");
  }

  console.log("Seeding completed.");
  await getPool().end();
}

seed().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});
