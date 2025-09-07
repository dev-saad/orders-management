import { Area } from "@/app/api/cities/[cityId]/areas/route";
import { City } from "@/app/api/cities/route";
import { apiGet } from "../base";

export const getCities = async () => {
 return apiGet<{ count: number; rows: City[] }>("/api/cities");
};

// export const getCities = async (): Promise<{
//  count: number;
//  rows: City[];
// }> => {
//  try {
//   const response = await fetch(
//    "https://orders-management-liart.vercel.app/api/cities",
//    {
//     next: { revalidate: 60 * 60 * 24 },
//     cache: "force-cache",
//    }
//   );
//   if (!response.ok) {
//    throw new Error("Failed to fetch latest cities");
//   }

//   const data = await response.json();
//   return data ?? { count: 0, rows: [] };
//  } catch (error) {
//   if (error) {
//    throw new Error("Error fetching the cities");
//   }
//   return { count: 0, rows: [] };
//  }
// };

export const getAreasByCityId = async (cityId: number) => {
 return apiGet<{ city: City; count: number; rows: Area[] }>(
  `/api/cities/${cityId}/areas`
 );
};

// export const getAreasByCityId = async (
//  cityId: number
// ): Promise<{ city: City; count: number; rows: Area[] }> => {
//  try {
//   const response = await fetch(
//    `https://orders-management-liart.vercel.app/api/cities/${cityId}/areas`,
//    {
//     next: { revalidate: 60 * 60 * 24 },
//     cache: "force-cache",
//    }
//   );
//   if (!response.ok) {
//    throw new Error("Failed to fetch latest selected city areas");
//   }

//   const data = await response.json();
//   return data ?? { city: {}, count: 0, rows: [] };
//  } catch (error) {
//   if (error) {
//    throw new Error("Error fetching the selected city areas");
//   }
//   return { city: { name: "", id: -1 }, count: 0, rows: [] };
//  }
// };
