import crypto from "node:crypto";

/**
 * Time-based dynamic QR token generator & verifier (HMAC-SHA256 TOTP-style).
 * Used when building.qrEnabled is true.
 */

export function generateQrSecret() {
  return crypto.randomBytes(32).toString("hex");
}

/**
 * Generate a token for a given building, secret, refresh interval, and timestamp.
 * @param {number} buildingId
 * @param {string} secret
 * @param {number} [refreshSeconds=30]
 * @param {number} [nowMs=Date.now()]
 * @returns {{ token: string, expiresAt: string, remainingSeconds: number }}
 */
export function generateBuildingQrToken(buildingId, secret, refreshSeconds = 30, nowMs = Date.now()) {
  const step = Math.max(10, refreshSeconds);
  const nowSec = Math.floor(nowMs / 1000);
  const counter = Math.floor(nowSec / step);
  const expiresSec = (counter + 1) * step;

  const hmac = crypto
    .createHmac("sha256", secret)
    .update(`${buildingId}:${counter}`)
    .digest("hex")
    .slice(0, 12)
    .toUpperCase();

  const token = `BLD-${buildingId}-${counter}-${hmac}`;
  return {
    token,
    expiresAt: new Date(expiresSec * 1000).toISOString(),
    remainingSeconds: Math.max(1, expiresSec - nowSec),
  };
}

/**
 * Verify a scanned QR token against current and previous time step (clock-skew tolerance).
 * @param {string} token
 * @param {number} buildingId
 * @param {string} secret
 * @param {number} [refreshSeconds=30]
 * @param {number} [nowMs=Date.now()]
 * @returns {boolean}
 */
export function verifyBuildingQrToken(token, buildingId, secret, refreshSeconds = 30, nowMs = Date.now()) {
  if (!token || typeof token !== "string") return false;
  const step = Math.max(10, refreshSeconds);
  const nowSec = Math.floor(nowMs / 1000);
  const currentCounter = Math.floor(nowSec / step);

  for (const offset of [0, -1]) {
    const counter = currentCounter + offset;
    const expectedHmac = crypto
      .createHmac("sha256", secret)
      .update(`${buildingId}:${counter}`)
      .digest("hex")
      .slice(0, 12)
      .toUpperCase();
    const expected = `BLD-${buildingId}-${counter}-${expectedHmac}`;
    if (token.length === expected.length && crypto.timingSafeEqual(Buffer.from(token), Buffer.from(expected))) {
      return true;
    }
  }
  return false;
}
