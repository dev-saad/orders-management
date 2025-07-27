"use server";

import { createClient } from "../../server";

export async function getUser() {
 const supabase = await createClient();
 const {
  data: { user },
 } = await supabase.auth.getUser();
 // if (userError) throw new Error("User not authenticated");
 return user;
}

export const logout = async () => {
 const supabase = await createClient();
 await supabase.auth.signOut();
};
