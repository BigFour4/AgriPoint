/**
 * Calculates the distance between two GPS coordinates in Kilometers using Haversine formula.
 */
export const calculateDistance = (lat1, lon1, lat2, lon2) => {
  // Safety check: specific check for null/undefined allows '0' as a valid coordinate
  if (
    lat1 === null ||
    lat1 === undefined ||
    lon1 === null ||
    lon1 === undefined ||
    lat2 === null ||
    lat2 === undefined ||
    lon2 === null ||
    lon2 === undefined
  ) {
    return 0;
  }

  const toRad = (value) => (value * Math.PI) / 180;
  const R = 6371; // Earth radius in km

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  // Return distance rounded to 1 decimal place
  return Number((R * c).toFixed(1));
};

/**
 * Calculates delivery cost based on base fare + distance.
 * Returns the Base Fare (1500) if distance is 0 or within the base Km.
 */
export const getDeliveryCost = (distanceKm) => {
  const baseFare = 1500;
  const ratePerKm = 200;
  const baseKm = 3;

  // Ensure input is a number and non-negative
  const dist = Math.max(0, Number(distanceKm) || 0);

  if (dist <= baseKm) {
    return baseFare;
  }

  const extraKm = dist - baseKm;

  // Calculate total: 1500 + (extra * 200)
  const totalCost = baseFare + extraKm * ratePerKm;

  // Round up to nearest 100 Naira for cleaner pricing (e.g., 1620 -> 1700)
  return Math.ceil(totalCost / 100) * 100;
};

/**
 * Calculates the platform commission (5%) with an optional cap.
 */
export const getPlatformFee = (subtotal) => {
  const PLATFORM_COMMISSION = 0.05; // 5%
  const PLATFORM_CAP = 5000; // Max fee cap

  // Ensure subtotal is a number
  const amount = Math.max(0, Number(subtotal) || 0);

  let fee = amount * PLATFORM_COMMISSION;

  if (fee > PLATFORM_CAP) {
    fee = PLATFORM_CAP;
  }

  return Math.ceil(fee);
};
