/** The cities people in Rukun live in, with the coordinates of their center. Same names as api/seed/text/places.ts. */
export const CITIES = [
  { name: "Ambon", latitude: -3.6954, longitude: 128.1814 },
  { name: "Balikpapan", latitude: -1.2379, longitude: 116.8529 },
  { name: "Banda Aceh", latitude: 5.5483, longitude: 95.3238 },
  { name: "Bandung", latitude: -6.9175, longitude: 107.6191 },
  { name: "Banjarmasin", latitude: -3.3186, longitude: 114.5944 },
  { name: "Bogor", latitude: -6.5971, longitude: 106.806 },
  { name: "Denpasar", latitude: -8.6705, longitude: 115.2126 },
  { name: "Jakarta", latitude: -6.2088, longitude: 106.8456 },
  { name: "Jayapura", latitude: -2.5916, longitude: 140.669 },
  { name: "Kupang", latitude: -10.1772, longitude: 123.607 },
  { name: "Makassar", latitude: -5.1477, longitude: 119.4327 },
  { name: "Malang", latitude: -7.9666, longitude: 112.6326 },
  { name: "Manado", latitude: 1.4748, longitude: 124.8421 },
  { name: "Mataram", latitude: -8.5833, longitude: 116.1167 },
  { name: "Medan", latitude: 3.5952, longitude: 98.6722 },
  { name: "Padang", latitude: -0.9471, longitude: 100.4172 },
  { name: "Palembang", latitude: -2.9761, longitude: 104.7754 },
  { name: "Pekanbaru", latitude: 0.5071, longitude: 101.4478 },
  { name: "Pontianak", latitude: -0.0263, longitude: 109.3425 },
  { name: "Semarang", latitude: -6.9667, longitude: 110.4167 },
  { name: "Solo", latitude: -7.5755, longitude: 110.8243 },
  { name: "Surabaya", latitude: -7.2575, longitude: 112.7521 },
  { name: "Yogyakarta", latitude: -7.7956, longitude: 110.3695 },
] as const;
export const CITY_NAMES: readonly string[] = CITIES.map((city) => city.name);

interface Place {
  latitude: number;
  longitude: number;
}
const EARTH_RADIUS_KM = 6371;
/** Farther away, the name of the city would say nothing about where the item is. */
const FARTHEST_KM = 300;

const distanceKm = (a: Place, b: Place): number => {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const half = (difference: number) => Math.sin(radians(difference) / 2) ** 2;
  const h = half(b.latitude - a.latitude) + Math.cos(radians(a.latitude)) * Math.cos(radians(b.latitude)) * half(b.longitude - a.longitude);
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
};

/** Name of the nearest known city, or null when none is near. Runs on the device, so nobody else learns the position. */
export const nearestCity = (place: Place): string | null => {
  const [nearest] = CITIES.map(({ name, ...center }) => ({ name, distance: distanceKm(place, center) })).sort((a, b) => a.distance - b.distance);
  return nearest.distance <= FARTHEST_KM ? nearest.name : null;
};
