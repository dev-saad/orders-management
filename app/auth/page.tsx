import { securedPath } from "@/lib/config";
import { getUser } from "@/lib/supabase/actions/server/user";
import { redirect } from "next/navigation";

const AuthPage = async () => {
 const user = await getUser();
 if (user?.id) {
  redirect(`/${securedPath}`);
 } else {
  redirect("login");
 }
};

export default AuthPage;
