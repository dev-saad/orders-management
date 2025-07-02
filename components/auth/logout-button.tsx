"use client";

import { Button } from "@/components/ui/button";
import { loginPath } from "@/lib/data";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

export function LogoutButton() {
 const router = useRouter();

 const logout = async () => {
  const supabase = createClient();
  await supabase.auth.signOut();
  router.push(loginPath);
  router.refresh();
 };

 return <Button onClick={logout}>Logout</Button>;
}
