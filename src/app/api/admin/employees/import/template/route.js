import { NextResponse } from "next/server";
import { requireRole } from "@/lib/guards";
import { buildEmployeeImportTemplateBuffer } from "@/lib/excel";

export async function GET() {
  const authResult = await requireRole(["admin", "super_admin"]);
  if (authResult.error) return authResult.error;

  const buffer = await buildEmployeeImportTemplateBuffer();
  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="template-impor-karyawan.xlsx"',
    },
  });
}
