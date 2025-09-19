import { apiGet } from "@/lib/api/base";
import { ProfileRow } from "@/lib/types/profileTypes";

export async function fetchProfileById(id: string) {
 return apiGet<ProfileRow>(`/api/profiles/${id}`, {
  cache: "force-cache",
 });
}
