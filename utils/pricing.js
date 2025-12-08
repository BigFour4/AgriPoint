export const calculateDistance = (lat1, lon1, lat2, lon2) => {
  if (!lat1 || !lon1 || !lat2 || !lon2) return 0;
  const toRad = (value) => (value * Math.PI) / 180;
  const R = 6371; // Earth radius km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(1));
};

export const getDeliveryCost = (distanceKm) => {
  const baseFare = 1500;
  const ratePerKm = 200;
  const baseKm = 3;

  if (distanceKm <= baseKm) return baseFare;
  const extraKm = distanceKm - baseKm;
  // Round up to nearest 100
  return Math.ceil((baseFare + extraKm * ratePerKm) / 100) * 100;
};

export const getPlatformFee = (subtotal) => {
  const PLATFORM_COMMISSION = 0.05; // 5%
  const PLATFORM_CAP = 5000; // Optional cap (e.g. max 5k fee)

  let fee = subtotal * PLATFORM_COMMISSION;

  if (fee > PLATFORM_CAP) fee = PLATFORM_CAP;

  return Math.ceil(fee);
};
