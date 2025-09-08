import { Area } from "@/app/api/cities/[cityId]/areas/route";
import { City } from "@/app/api/cities/route";
import { apiGet } from "../base";

export const getCities = async () => {
 return apiGet<{ count: number; rows: City[] }>("/api/cities", {
  cache: "force-cache",
  next: { revalidate: 60 * 60 * 24 },
 });
};

export const getAreasByCityId = async (cityId: number) => {
 return apiGet<{ city: City; count: number; rows: Area[] }>(
  `/api/cities/${cityId}/areas`
 );
};
