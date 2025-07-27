import { getUser } from "@/lib/supabase/actions/server/user";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { buttonVariants } from "../ui/button";
import { LogoutButton } from "./logout-button";

export async function AuthButton() {
 const user = await getUser();

 return (
  <div>
   {user?.id ? (
    <div className="flex items-center gap-4">
     <LogoutButton />
    </div>
   ) : (
    <div className="flex gap-2">
     <Link
      href="/auth/login"
      className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
      Sign in
     </Link>
     <Link
      href="/auth/sign-up"
      className={cn(buttonVariants({ variant: "default", size: "sm" }))}>
      Sign up
     </Link>
    </div>
   )}
  </div>
 );
}
