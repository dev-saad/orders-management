"use server";

import { loginPath, securedPath } from "@/lib/config";
import { getUser } from "@/lib/supabase/actions/server/user";
import { redirect } from "next/navigation";

const homePage = async () => {
 const user = await getUser();
 if (user?.id) {
  redirect(`${securedPath}/dashboard`);
 } else {
  redirect(loginPath);
 }
};

export default homePage;
