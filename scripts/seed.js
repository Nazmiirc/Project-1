import { eq } from "drizzle-orm";
import { getDb, getPool } from "../src/lib/db/index.js";
import { jobRoles, systemSettings, users } from "../src/lib/db/schema.js";
import { getAuth } from "../src/lib/auth.js";
import { DEFAULT_SETTINGS } from "../src/lib/settings.js";

const INITIAL_JOB_ROLES = [
  "Dancer",
  "Cameraman",
  "MC",
  "HR",
  "Fotographer",
  "Talent Manager",
];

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

  // 2. Seed job_roles
  const roleMap = new Map();
  for (const roleName of INITIAL_JOB_ROLES) {
    let [existing] = await db
      .select()
      .from(jobRoles)
      .where(eq(jobRoles.name, roleName))
      .limit(1);
    if (!existing) {
      [existing] = await db.insert(jobRoles).values({ name: roleName }).returning();
    }
    roleMap.set(roleName, existing);
  }

  // 3. Seed Super Admin & Sample Employee
  const hrRole = roleMap.get("HR");
  const dancerRole = roleMap.get("Dancer");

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
        jobRoleId: hrRole?.id,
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
        jobRoleId: dancerRole?.id,
        workDurationMinutes: 540,
        isActive: true,
      },
    });
    console.log("Created Sample Employee: EMP001 / karyawan1@perusahaan.co.id (pw: Password123!)");
  } else if (!existingEmp.jobRoleId && dancerRole) {
    await db
      .update(users)
      .set({ jobRoleId: dancerRole.id })
      .where(eq(users.id, existingEmp.id));
  }

  console.log("Seeding completed.");
  await getPool().end();
}

seed().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});
