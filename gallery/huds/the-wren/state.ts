// What the boat knows right now. Every needle, counter and pencil mark reads from here.
const depth = 2380, limit = 2500, climb = 30; // metres, metres, metres a minute
export const now = {
  depth, limit,
  bar: Math.round((1026 * 9.81 * depth) / 1e5), // weight of the seawater above
  heading: 75, bearing: 63, range: 18,
  oxygen: 3.5, up: depth / climb / 60, // hours left, and hours needed to reach the surface
  battery: 55,
  samples: 4, slots: 6,
};
// The string is taut down to 750 m. After that the walls close in and it drops 13 units for every 100 m.
export const TAUT = 58;
export const sag = (d: number) => Math.max(0, d - 750) * 0.13;
