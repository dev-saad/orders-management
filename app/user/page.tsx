import { getUser } from "@/lib/supabase/actions/server/user";
import { redirect } from "next/navigation";

const UserPage = async () => {
 const user = await getUser();
 if (user?.id) {
  redirect("/user/dashboard");
 }
};

export default UserPage;
