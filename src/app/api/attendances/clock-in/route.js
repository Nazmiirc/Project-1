import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { requireAuth } from "@/lib/guards";
import { db } from "@/lib/db";
import { attendances, buildings } from "@/lib/db/schema";
import { getSystemSettings } from "@/lib/settings";
import { computeTargetClockOut, toWibDateString } from "@/lib/time";
import { findNearestBuilding } from "@/lib/geo";
import { verifyBuildingQrToken } from "@/lib/totp";
import { uploadPrivatePhoto } from "@/lib/r2";
import { clockInSchema } from "@/lib/validators/attendance";

export async function POST(request) {
  const authResult = await requireAuth();
  if (authResult.error) return authResult.error;

  const { user } = authResult;

  try {
    const formData = await request.formData();
    const photo = formData.get("photo");
    const parsed = clockInSchema.safeParse({
      lat: formData.get("lat"),
      lng: formData.get("lng"),
      device: formData.get("device"),
      idempotency_key: formData.get("idempotency_key"),
      qr_token: formData.get("qr_token"),
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data clock-in tidak valid." },
        { status: 400 }
      );
    }

    if (!(photo instanceof File) || photo.size === 0) {
      return NextResponse.json({ error: "Foto selfie kamera wajib dilampirkan." }, { status: 400 });
    }

    if (photo.size > 2 * 1024 * 1024) {
      return NextResponse.json({ error: "Ukuran foto maksimal 2 MB." }, { status: 400 });
    }

    const { lat, lng, device, idempotency_key: idempotencyKey, qr_token: qrToken } = parsed.data;

    // 1. Idempotency check
    const [existingIdempotent] = await db
      .select()
      .from(attendances)
      .where(eq(attendances.idempotencyKey, idempotencyKey))
      .limit(1);

    if (existingIdempotent) {
      return NextResponse.json(
        { session: existingIdempotent, server_now: new Date().toISOString(), idempotent: true },
        { status: 200 }
      );
    }

    // 2. Check no active OPEN session & no duplicate today
    const serverNow = new Date();
    const attendanceDate = toWibDateString(serverNow);
    const settings = await getSystemSettings();

    const [openSession] = await db
      .select()
      .from(attendances)
      .where(and(eq(attendances.userId, user.id), eq(attendances.status, "OPEN")))
      .limit(1);

    if (openSession) {
      return NextResponse.json(
        {
          error:
            "Anda masih memiliki sesi kerja aktif (OPEN) yang belum di-clock-out. Hubungi Admin jika lupa clock-out.",
        },
        { status: 409 }
      );
    }

    const [sameDay] = await db
      .select()
      .from(attendances)
      .where(and(eq(attendances.userId, user.id), eq(attendances.attendanceDate, attendanceDate)))
      .limit(1);

    if (sameDay) {
      return NextResponse.json(
        { error: "Catatan absensi untuk tanggal hari ini sudah ada." },
        { status: 409 }
      );
    }

    // 3. Validate GPS radius & QR if enabled
    const allBuildings = await db.select().from(buildings);
    const { building: nearestBuilding, distanceMeters, withinRadius } = findNearestBuilding(
      lat,
      lng,
      allBuildings
    );

    if (!settings.allowClockInOutsideRadius && allBuildings.length > 0 && !withinRadius) {
      return NextResponse.json(
        {
          error: `Lokasi Anda berada di luar radius gedung (${distanceMeters}m dari ${nearestBuilding?.name}).`,
        },
        { status: 403 }
      );
    }

    let userBuilding = allBuildings.find((b) => b.id === user.buildingId) || nearestBuilding;
    let clockInMethod = "selfie_gps";

    const qrRequired =
      settings.globalQrMode === "required" && Boolean(userBuilding?.qrEnabled);
    const qrOptional =
      settings.globalQrMode === "optional" && Boolean(userBuilding?.qrEnabled);

    if (qrRequired || (qrOptional && qrToken)) {
      if (!qrToken) {
        return NextResponse.json({ error: "Scan QR gedung wajib dilakukan." }, { status: 400 });
      }
      // Match against any QR-enabled building
      const matchedBuilding = allBuildings.find(
        (b) =>
          b.qrEnabled &&
          verifyBuildingQrToken(qrToken, b.id, b.qrSecretKey, b.qrRefreshSeconds, serverNow.getTime())
      );
      if (!matchedBuilding) {
        return NextResponse.json({ error: "QR Code tidak valid atau sudah kedaluwarsa." }, { status: 400 });
      }
      userBuilding = matchedBuilding;
      clockInMethod = "selfie_qr";
    }

    // 4. Upload photo to private R2
    const photoBuffer = Buffer.from(await photo.arrayBuffer());
    const photoKey = `attendances/${attendanceDate}/${user.id}-${Date.now()}.jpg`;
    await uploadPrivatePhoto(photoKey, photoBuffer, photo.type || "image/jpeg");

    const workMinutes = user.workDurationMinutes || settings.defaultWorkMinutes || 540;
    const targetClockOutAt = computeTargetClockOut(serverNow, workMinutes);

    // 5. Transactional insert
    const created = await db.transaction(async (tx) => {
      const [again] = await tx
        .select()
        .from(attendances)
        .where(eq(attendances.idempotencyKey, idempotencyKey))
        .limit(1);
      if (again) return again;

      const [inserted] = await tx
        .insert(attendances)
        .values({
          userId: user.id,
          attendanceDate,
          status: "OPEN",
          clockInAt: serverNow,
          targetClockOutAt,
          clockInPhotoPath: photoKey,
          clockInLat: lat,
          clockInLng: lng,
          clockInDevice: device,
          clockInMethod,
          clockInBuildingId: userBuilding?.id || null,
          inputSource: "self",
          idempotencyKey,
        })
        .returning();

      return inserted;
    });

    return NextResponse.json(
      {
        session: created,
        server_now: serverNow.toISOString(),
        distance_meters: distanceMeters,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Clock-in error:", err);
    return NextResponse.json(
      { error: err?.message || "Gagal melakukan clock-in." },
      { status: 500 }
    );
  }
}
