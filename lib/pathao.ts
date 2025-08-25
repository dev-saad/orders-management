// lib/pathao.ts

const BASE =
 process.env.PATHAO_BASE_URL ?? "https://courier-api-sandbox.pathao.com";

type TokenResp = {
 token_type: "Bearer";
 expires_in: number;
 access_token: string;
 refresh_token?: string;
};

export type City = { city_id: number; city_name: string };
export type Zone = { zone_id: number; zone_name: string };

/** Private: get an access token from Pathao (no cache at fetch level). */
async function getPathaoToken(): Promise<string> {
 try {
  const res = await fetch(`${BASE}/aladdin/api/v1/issue-token`, {
   method: "POST",
   headers: { "Content-Type": "application/json" },
   cache: "no-store",
   body: JSON.stringify({
    client_id: process.env.PATHAO_CLIENT_ID,
    client_secret: process.env.PATHAO_CLIENT_SECRET,
    grant_type: "password",
    username: process.env.PATHAO_USERNAME,
    password: process.env.PATHAO_PASSWORD,
   }),
  });

  if (!res.ok) {
   throw new Error(`Token error ${res.status}: ${await res.text()}`);
  }
  const json = (await res.json()) as TokenResp;
  return json.access_token;
 } catch (error) {
  console.error("Pathao token error:", error);
  throw error;
 }
}

/** Get all cities (light caching ok—these rarely change). */
export async function getPathaoCities(): Promise<{ cities: City[] }> {
 try {
  const token = await getPathaoToken();
  const res = await fetch(`${BASE}/aladdin/api/v1/city-list`, {
   headers: {
    "Content-Type": "application/json; charset=UTF-8",
    Authorization: `Bearer ${token}`,
   },
   next: { revalidate: 60 * 60 * 24 }, // 24h
  });

  if (!res.ok) {
   throw new Error(`Cities error ${res.status}: ${await res.text()}`);
  }
  const json = await res.json();
  return { cities: (json?.data?.data as City[]) ?? [] };
 } catch (error) {
  console.error("Error fetching Pathao cities:", error);
  return { cities: [] };
 }
}

/** Get zones for a city (also cacheable per city). */
export async function getPathaoZonesByCity(
 cityId: number
): Promise<{ zones: Zone[] }> {
 try {
  if (!Number.isFinite(cityId) || cityId <= 0) {
   return { zones: [] };
  }

  const token = await getPathaoToken();
  const res = await fetch(`${BASE}/aladdin/api/v1/cities/${cityId}/zone-list`, {
   headers: {
    "Content-Type": "application/json; charset=UTF-8",
    Authorization: `Bearer ${token}`,
   },
   next: { revalidate: 60 * 60 * 24 }, // 24h
  });

  if (!res.ok) {
   throw new Error(`Zones error ${res.status}: ${await res.text()}`);
  }
  const json = await res.json();
  return { zones: (json?.data?.data as Zone[]) ?? [] };
 } catch (error) {
  console.error("Error fetching Pathao zones:", error);
  return { zones: [] };
 }
}

/* Optional tiny mappers for your combobox */
// export const mapCitiesToItems = (cities: City[]) =>
//  cities.map((c) => ({ label: c.city_name, value: String(c.city_id) }));

// export const mapZonesToItems = (zones: Zone[]) =>
//  zones.map((z) => ({ label: z.zone_name, value: String(z.zone_id) }));
