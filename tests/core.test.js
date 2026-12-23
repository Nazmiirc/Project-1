import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  toWibDateString,
  computeTargetClockOut,
  computeWorkDuration,
  formatMinutesToHHMM,
} from "../src/lib/time.js";
import { haversineDistanceMeters, findNearestBuilding } from "../src/lib/geo.js";
import {
  generateQrSecret,
  generateBuildingQrToken,
  verifyBuildingQrToken,
} from "../src/lib/totp.js";
import { buildAttendanceWorkbookBuffer } from "../src/lib/excel.js";
import ExcelJS from "@protobi/exceljs";

describe("Time & Cross-Day Shift Logic (WIB)", () => {
  it("converts UTC timestamp to WIB date string accurately", () => {
    // 2026-12-10T17:30:00Z = 2026-12-11 00:30 WIB
    const d = new Date("2026-12-10T17:30:00Z");
    assert.equal(toWibDateString(d), "2026-12-11");
  });

  it("computes target clock-out 9 hours later across midnight", () => {
    const clockIn = new Date("2026-12-10T15:00:00Z"); // 22:00 WIB on Dec 10
    const target = computeTargetClockOut(clockIn, 540);
    assert.equal(target.toISOString(), "2026-12-11T00:00:00.000Z"); // 07:00 WIB on Dec 11
  });

  it("calculates duration and overtime minutes above 540", () => {
    const clockIn = new Date("2026-12-10T01:00:00Z");
    const clockOut = new Date("2026-12-10T10:30:00Z"); // 9h 30m = 570 mins
    const { durationMinutes, overtimeMinutes } = computeWorkDuration(clockIn, clockOut, 540);
    assert.equal(durationMinutes, 570);
    assert.equal(overtimeMinutes, 30);
    assert.equal(formatMinutesToHHMM(durationMinutes), "09:30");
  });
});

describe("Geolocation Haversine", () => {
  it("calculates distance and detects nearest building within radius", () => {
    const buildings = [
      { id: 1, name: "Gedung A", latitude: -6.2, longitude: 106.8, radiusMeters: 150 },
      { id: 2, name: "Gedung B", latitude: -6.25, longitude: 106.85, radiusMeters: 150 },
    ];
    const dist = haversineDistanceMeters(-6.2, 106.8, -6.2005, 106.8005);
    assert.ok(dist > 0 && dist < 100);

    const res = findNearestBuilding(-6.2005, 106.8005, buildings);
    assert.equal(res.building.id, 1);
    assert.equal(res.withinRadius, true);
  });
});

describe("Dynamic QR TOTP", () => {
  it("generates and verifies valid building QR token", () => {
    const secret = generateQrSecret();
    const now = 1798000000000;
    const { token } = generateBuildingQrToken(1, secret, 30, now);
    assert.equal(verifyBuildingQrToken(token, 1, secret, 30, now), true);
    assert.equal(verifyBuildingQrToken(token, 2, secret, 30, now), false);
    assert.equal(verifyBuildingQrToken("INVALID-TOKEN", 1, secret, 30, now), false);
  });
});

describe("Excel 2-Sheet Export", () => {
  it("generates workbook with Rekap Karyawan and Log Detail Harian sheets", async () => {
    const employees = [
      {
        id: "u1",
        nip: "EMP001",
        name: "Budi",
        divisionName: "Divisi 1",
        groupName: "Group A",
        buildingName: "Gedung A",
      },
    ];
    const logs = [
      {
        id: 1,
        userId: "u1",
        attendanceDate: "2026-12-23",
        status: "PRESENT",
        clockInAt: new Date("2026-12-23T01:00:00Z"),
        clockOutAt: new Date("2026-12-23T10:15:00Z"),
        durationMinutes: 555,
        overtimeMinutes: 15,
        clockInLat: -6.2,
        clockInLng: 106.8,
        clockInDevice: "mobile",
        clockInMethod: "selfie_gps",
        inputSource: "self",
        adminNote: null,
        nip: "EMP001",
        name: "Budi",
        divisionName: "Divisi 1",
        groupName: "Group A",
        buildingName: "Gedung A",
      },
    ];

    const buffer = await buildAttendanceWorkbookBuffer(employees, logs, 16);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer);
    assert.equal(wb.worksheets.length, 2);
    assert.equal(wb.worksheets[0].name, "Rekap Karyawan");
    assert.equal(wb.worksheets[1].name, "Log Detail Harian");
  });
});
