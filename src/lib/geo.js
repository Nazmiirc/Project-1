/**
 * Geolocation utilities using Haversine formula.
 */

const EARTH_RADIUS_METERS = 6371000;

function toRadians(deg) {
  return (deg * Math.PI) / 180;
}

/**
 * Calculate distance in meters between two lat/lng coordinates.
 * @param {number} lat1
 * @param {number} lng1
 * @param {number} lat2
 * @param {number} lng2
 * @returns {number} Distance in meters (rounded)
 */
export function haversineDistanceMeters(lat1, lng1, lat2, lng2) {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_METERS * c);
}

/**
 * Find the closest building and check if coordinate is within its radius.
 * @param {number} lat
 * @param {number} lng
 * @param {Array<{ id: number, name: string, latitude: number, longitude: number, radiusMeters: number }>} buildings
 * @returns {{ building: object|null, distanceMeters: number|null, withinRadius: boolean }}
 */
export function findNearestBuilding(lat, lng, buildings) {
  if (!buildings || buildings.length === 0) {
    return { building: null, distanceMeters: null, withinRadius: false };
  }
  let nearest = null;
  let minDistance = Infinity;
  for (const b of buildings) {
    const dist = haversineDistanceMeters(lat, lng, b.latitude, b.longitude);
    if (dist < minDistance) {
      minDistance = dist;
      nearest = b;
    }
  }
  return {
    building: nearest,
    distanceMeters: minDistance,
    withinRadius: nearest ? minDistance <= nearest.radiusMeters : false,
  };
}
