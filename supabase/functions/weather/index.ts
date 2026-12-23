import { admin, body, HttpError, requireUser, serve } from "../_shared/core.ts";
import { choosePlace, parsePlace } from "../_shared/places.ts";

// Open-Meteo. The free host is for non-commercial use; set OPEN_METEO_API_KEY to switch to the commercial host.
const apiKey = Deno.env.get("OPEN_METEO_API_KEY");
const get = async (host: string, path: string, q: Record<string, string>) => {
  const url = new URL(`https://${apiKey ? "customer-" : ""}${host}${path}`);
  Object.entries({ ...q, ...(apiKey ? { apikey: apiKey } : {}) }).forEach(([k, v]) => url.searchParams.set(k, v));
  const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new HttpError(502, "WEATHER_UNAVAILABLE", "The forecast is not available right now.");
  return res.json();
};

serve(async (req) => {
  const user = await requireUser(req);
  const input = await body<{ city?: string; latitude?: number; longitude?: number }>(req);
  const place = typeof input.latitude === "number" && typeof input.longitude === "number"
    ? { latitude: Math.round(input.latitude * 10) / 10, longitude: Math.round(input.longitude * 10) / 10, name: input.city ?? null }
    : null;
  const city = input.city?.trim().slice(0, 80).toLowerCase();
  if (!place && !city) throw new HttpError(400, "NO_PLACE", "Add your city to see the weather.");
  const home = place ? null : (await admin.from("profiles").select("country").eq("id", user.id).maybeSingle()).data?.country ?? null;
  const want = place ? null : parsePlace(city!, home);
  const key = place ? `${place.latitude},${place.longitude}` : `v2:${home ?? ""}:${want!.name}:${want!.hints.join()}`;
  const { data: hit } = await admin.from("weather_cache").select("payload,fetched_at").eq("key", key).maybeSingle();
  if (hit && Date.now() - Date.parse(hit.fetched_at) < 3_600_000) return hit.payload;

  let at = place as { latitude: number; longitude: number; name: string | null } | null;
  if (!at) {
    const g = await get("geocoding-api.open-meteo.com", "/v1/search", { name: want!.name, count: "10" });
    const found = choosePlace(g.results ?? [], want!.name, want!.hints, home);
    if (!found) throw new HttpError(404, "PLACE_NOT_FOUND", "We could not find that place.");
    at = found;
  }
  const f = await get("api.open-meteo.com", "/v1/forecast", {
    latitude: String(at!.latitude), longitude: String(at!.longitude), timezone: "auto", forecast_days: "16",
    current: "temperature_2m,apparent_temperature,weather_code,wind_speed_10m",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
  });
  const payload = {
    place: at!.name, latitude: at!.latitude, longitude: at!.longitude,
    current: { temperature: f.current.temperature_2m, feelsLike: f.current.apparent_temperature, code: f.current.weather_code, wind: f.current.wind_speed_10m },
    daily: f.daily.time.map((date: string, i: number) => ({
      date, code: f.daily.weather_code[i], max: f.daily.temperature_2m_max[i], min: f.daily.temperature_2m_min[i], rain: f.daily.precipitation_probability_max[i],
    })),
  };
  await admin.from("weather_cache").upsert({ key, payload, fetched_at: new Date().toISOString() });
  return payload;
});
