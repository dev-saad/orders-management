import { ProfileRow } from "@/lib/types/profileTypes";
import { supabase } from "../../client";

export async function fetchProfileById(id: string) {
 const { data, error } = await supabase
  .from("profiles")
  .select("id, email, first_name, last_name")
  .eq("id", id)
  .single();

 if (error) throw error;
 return data as unknown as ProfileRow;
}
