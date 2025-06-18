import { SignUpForm } from "@/components/auth/sign-up-form";
import { getUser } from "@/lib/supabase/actions/user";
import { redirect } from "next/navigation";

export default async function Page() {
 const user = await getUser();
 if (user) {
  redirect("/"); // Immediately redirect if logged in
 }
 return <SignUpForm />;
}
