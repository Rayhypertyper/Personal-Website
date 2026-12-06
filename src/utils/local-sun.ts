import { TIME_ZONE_CITIES, type Place } from "../data/time-zone-cities";

export type SunPosition = {
  /** Degrees above the horizon, negative once it has set. */
  altitude: number;
  /** Degrees the sky has turned since solar noon, from -180 to 180. */
  hourAngle: number;
  /** How far through the daylight: 0 at sunrise, 1 at sunset, outside that range at night. */
  day: number;
  /** How far through the night: 0 at sunset, 1 at sunrise, outside that range by day. */
  night: number;
  /**
   * How far from noon, in degrees of hour angle, the sun passes `height` on this day: 0 if it never
   * climbs that high, 180 if it never sinks that low.
   */
  turnAt: (height: number) => number;
};

const RADIANS = Math.PI / 180;
const DAY_MS = 86_400_000;
// Where the sun's center sits at sunrise and sunset, once refraction and its own size count.
export const HORIZON = -0.833;

// Older names that browsers still report for a few zones.
const RENAMED_CITIES: Readonly<Record<string, string>> = {
  Ashkhabad: "Ashgabat",
  Calcutta: "Kolkata",
  Coral_Harbour: "Atikokan",
  Dacca: "Dhaka",
  Enderbury: "Kanton",
  Faeroe: "Faroe",
  Godthab: "Nuuk",
  Katmandu: "Kathmandu",
  Kiev: "Kyiv",
  Ponape: "Pohnpei",
  Rangoon: "Yangon",
  Saigon: "Ho_Chi_Minh",
  Thimbu: "Thimphu",
  Truk: "Chuuk",
  Ulan_Bator: "Ulaanbaatar",
};

const wrapDegrees = (degrees: number) => ((degrees + 540) % 360) - 180;

// Without a known city: the zone's own meridian, at a middle latitude. Daylight saving puts clocks
// ahead, so standard time is the larger offset behind UTC, and a zone that saves in January is south.
const meridianPlace = (): Place => {
  const year = new Date().getFullYear();
  const january = new Date(year, 0, 1).getTimezoneOffset();
  const july = new Date(year, 6, 1).getTimezoneOffset();
  return { latitude: january < july ? -35 : 40, longitude: -Math.max(january, july) / 4 };
};

let visitorPlace: Place | undefined;

/** Where the visitor probably is: their time zone's main city. Nothing leaves the browser. */
const findVisitor = (): Place => {
  if (visitorPlace) return visitorPlace;
  const city = Intl.DateTimeFormat().resolvedOptions().timeZone?.split("/").pop() ?? "";
  visitorPlace = TIME_ZONE_CITIES.get(RENAMED_CITIES[city] ?? city) ?? meridianPlace();
  return visitorPlace;
};

/** The sun as the visitor sees it at `time` (ms since 1970), from NOAA's approximation, good to a few minutes. */
export const sunAt = (time: number): SunPosition => {
  const { latitude, longitude } = findVisitor();
  const yearStart = Date.UTC(new Date(time).getUTCFullYear(), 0, 1);
  const year = ((2 * Math.PI) / 365) * ((time - yearStart) / DAY_MS - 0.5);
  const equationOfTime = 229.18 * (0.000075 + 0.001868 * Math.cos(year) - 0.032077 * Math.sin(year)
    - 0.014615 * Math.cos(2 * year) - 0.040849 * Math.sin(2 * year));
  const declination = 0.006918 - 0.399912 * Math.cos(year) + 0.070257 * Math.sin(year)
    - 0.006758 * Math.cos(2 * year) + 0.000907 * Math.sin(2 * year)
    - 0.002697 * Math.cos(3 * year) + 0.00148 * Math.sin(3 * year);

  const solarMinutes = (time % DAY_MS) / 60_000 + equationOfTime + 4 * longitude;
  const hourAngle = wrapDegrees(solarMinutes / 4 - 180);
  const lat = latitude * RADIANS;
  const altitude = Math.asin(
    Math.sin(lat) * Math.sin(declination) + Math.cos(lat) * Math.cos(declination) * Math.cos(hourAngle * RADIANS),
  ) / RADIANS;

  const turnAt = (height: number) => {
    const cosine = (Math.sin(height * RADIANS) - Math.sin(lat) * Math.sin(declination))
      / (Math.cos(lat) * Math.cos(declination));
    return Math.acos(Math.min(1, Math.max(-1, cosine))) / RADIANS;
  };
  // How far from noon the sun rises and sets: 0 through a polar night, 180 under the midnight sun.
  const halfDay = turnAt(HORIZON);
  const halfNight = 180 - halfDay;

  return {
    altitude,
    hourAngle,
    day: halfDay > 0 ? (hourAngle + halfDay) / (2 * halfDay) : -1,
    night: halfNight > 0 ? (wrapDegrees(hourAngle - 180) + halfNight) / (2 * halfNight) : -1,
    turnAt,
  };
};
