"use server";

import { createClient } from "../server";

export async function getUser() {
 const supabase = await createClient();
 const {
  data: { user },
  error: userError,
 } = await supabase.auth.getUser();
 if (userError || !user) throw new Error("User not authenticated");
 return user;
}
