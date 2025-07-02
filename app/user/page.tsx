import { getUser } from "@/lib/supabase/actions/user";
import { redirect } from "next/navigation";

const page = async () => {
 const user = await getUser();
 if (user?.id) {
  redirect("/user/dashboard");
 }
};

export default page;
