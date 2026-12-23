import ExcelJS from "@protobi/exceljs";
import { formatWibTime, formatMinutesToHHMM } from "./time.js";

const STATUS_LABELS = {
  OPEN: "Sedang Bekerja (OPEN)",
  PRESENT: "Hadir",
  INCOMPLETE: "Belum Clock-Out",
  UNDER_HOURS: "Kurang Jam (Override)",
  SICK: "Sakit",
  PERMIT: "Izin",
  ALPHA: "Alpha",
};

/**
 * Generate 2-sheet Excel (.xlsx) workbook buffer matching PRD 7.2:
 * Sheet 1: Rekap Karyawan
 * Sheet 2: Log Detail Harian
 *
 * @param {Array<object>} employees
 * @param {Array<object>} logs
 * @param {number} [staleSessionHours=16]
 * @returns {Promise<Buffer>}
 */
export async function buildAttendanceWorkbookBuffer(employees, logs, staleSessionHours = 16) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Aplikasi Absensi Perusahaan";
  workbook.created = new Date();

  const nowMs = Date.now();
  const staleMs = staleSessionHours * 3600 * 1000;

  // Aggregate per employee
  const summaryMap = new Map();
  for (const emp of employees) {
    summaryMap.set(emp.id, {
      nip: emp.nip,
      name: emp.name,
      divisionName: emp.divisionName || "-",
      groupName: emp.groupName || "-",
      buildingName: emp.buildingName || "-",
      presentCount: 0,
      underHoursCount: 0,
      incompleteCount: 0,
      sickCount: 0,
      permitCount: 0,
      alphaCount: 0,
      totalWorkMinutes: 0,
      totalOvertimeMinutes: 0,
    });
  }

  for (const log of logs) {
    const rec = summaryMap.get(log.userId);
    if (!rec) continue;

    const isStaleOpen =
      log.status === "OPEN" &&
      log.clockInAt &&
      nowMs - new Date(log.clockInAt).getTime() > staleMs;

    const effectiveStatus = isStaleOpen ? "INCOMPLETE" : log.status;

    if (effectiveStatus === "PRESENT") rec.presentCount += 1;
    else if (effectiveStatus === "UNDER_HOURS") rec.underHoursCount += 1;
    else if (effectiveStatus === "INCOMPLETE") rec.incompleteCount += 1;
    else if (effectiveStatus === "SICK") rec.sickCount += 1;
    else if (effectiveStatus === "PERMIT") rec.permitCount += 1;
    else if (effectiveStatus === "ALPHA") rec.alphaCount += 1;

    if (typeof log.durationMinutes === "number") {
      rec.totalWorkMinutes += log.durationMinutes;
    }
    if (typeof log.overtimeMinutes === "number") {
      rec.totalOvertimeMinutes += log.overtimeMinutes;
    }
  }

  // Sheet 1 — Rekap Karyawan
  const sheet1 = workbook.addWorksheet("Rekap Karyawan");
  sheet1.columns = [
    { header: "NIP", key: "nip", width: 16 },
    { header: "Nama", key: "name", width: 26 },
    { header: "Divisi", key: "divisionName", width: 18 },
    { header: "Group", key: "groupName", width: 18 },
    { header: "Gedung", key: "buildingName", width: 18 },
    { header: "Total Hadir (>= 9 jam)", key: "presentCount", width: 22 },
    { header: "Kurang Jam (Override)", key: "underHoursCount", width: 22 },
    { header: "Belum Clock-Out", key: "incompleteCount", width: 18 },
    { header: "Sakit", key: "sickCount", width: 10 },
    { header: "Izin", key: "permitCount", width: 10 },
    { header: "Alpha", key: "alphaCount", width: 10 },
    { header: "Total Jam Kerja", key: "totalHours", width: 16 },
    { header: "Total Selisih Lebih (> 9 jam)", key: "totalOvertime", width: 26 },
  ];

  sheet1.getRow(1).font = { bold: true };

  for (const rec of summaryMap.values()) {
    sheet1.addRow({
      nip: rec.nip,
      name: rec.name,
      divisionName: rec.divisionName,
      groupName: rec.groupName,
      buildingName: rec.buildingName,
      presentCount: rec.presentCount,
      underHoursCount: rec.underHoursCount,
      incompleteCount: rec.incompleteCount,
      sickCount: rec.sickCount,
      permitCount: rec.permitCount,
      alphaCount: rec.alphaCount,
      totalHours: formatMinutesToHHMM(rec.totalWorkMinutes),
      totalOvertime: formatMinutesToHHMM(rec.totalOvertimeMinutes),
    });
  }

  // Sheet 2 — Log Detail Harian
  const sheet2 = workbook.addWorksheet("Log Detail Harian");
  sheet2.columns = [
    { header: "Tanggal", key: "attendanceDate", width: 14 },
    { header: "NIP", key: "nip", width: 16 },
    { header: "Nama", key: "name", width: 26 },
    { header: "Divisi", key: "divisionName", width: 18 },
    { header: "Group", key: "groupName", width: 18 },
    { header: "Gedung Terdaftar", key: "buildingName", width: 18 },
    { header: "Jam Masuk", key: "clockIn", width: 14 },
    { header: "Jam Pulang", key: "clockOut", width: 14 },
    { header: "Durasi (Jam:Menit)", key: "duration", width: 18 },
    { header: "Selisih > 9 Jam", key: "overtime", width: 16 },
    { header: "Status", key: "status", width: 22 },
    { header: "Metode", key: "method", width: 14 },
    { header: "Perangkat", key: "device", width: 12 },
    { header: "Koordinat Masuk", key: "coords", width: 24 },
    { header: "Sumber Input", key: "source", width: 16 },
    { header: "Catatan Admin", key: "adminNote", width: 30 },
  ];

  sheet2.getRow(1).font = { bold: true };

  for (const log of logs) {
    const isStaleOpen =
      log.status === "OPEN" &&
      log.clockInAt &&
      nowMs - new Date(log.clockInAt).getTime() > staleMs;
    const effectiveStatus = isStaleOpen ? "INCOMPLETE" : log.status;

    sheet2.addRow({
      attendanceDate: log.attendanceDate,
      nip: log.nip,
      name: log.name,
      divisionName: log.divisionName || "-",
      groupName: log.groupName || "-",
      buildingName: log.buildingName || "-",
      clockIn: log.clockInAt ? formatWibTime(log.clockInAt) : "-",
      clockOut: log.clockOutAt ? formatWibTime(log.clockOutAt) : "-",
      duration: formatMinutesToHHMM(log.durationMinutes),
      overtime: formatMinutesToHHMM(log.overtimeMinutes),
      status: STATUS_LABELS[effectiveStatus] || effectiveStatus,
      method:
        log.clockInMethod === "selfie_qr"
          ? "Selfie+QR"
          : log.clockInMethod === "selfie_gps"
            ? "Selfie+GPS"
            : "-",
      device:
        log.clockInDevice === "mobile"
          ? "Mobile"
          : log.clockInDevice === "desktop"
            ? "Desktop"
            : "-",
      coords:
        log.clockInLat != null && log.clockInLng != null
          ? `${log.clockInLat.toFixed(6)}, ${log.clockInLng.toFixed(6)}`
          : "-",
      source: log.inputSource === "admin_override" ? "Koreksi Admin" : "Mandiri",
      adminNote: log.adminNote || "-",
    });
  }

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}

/**
 * Generate an Excel template for bulk importing >100 employees.
 * @returns {Promise<Buffer>}
 */
export async function buildEmployeeImportTemplateBuffer() {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Template Karyawan");
  sheet.columns = [
    { header: "nip", key: "nip", width: 16 },
    { header: "name", key: "name", width: 28 },
    { header: "email", key: "email", width: 30 },
    { header: "password", key: "password", width: 18 },
    { header: "building", key: "building", width: 20 },
    { header: "division", key: "division", width: 20 },
    { header: "group", key: "group", width: 20 },
    { header: "work_duration_minutes", key: "work_duration_minutes", width: 22 },
  ];
  sheet.getRow(1).font = { bold: true };
  sheet.addRow({
    nip: "EMP001",
    name: "Budi Santoso",
    email: "budi.santoso@perusahaan.co.id",
    password: "Password123!",
    building: "Gedung A",
    division: "Divisi Produksi",
    group: "Group Alpha",
    work_duration_minutes: 540,
  });
  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
