import { securedPath } from "@/lib/config";
import { getUser } from "@/lib/supabase/actions/server/user";
import { redirect } from "next/navigation";

export default async function RootLayout({
 children,
}: Readonly<{
 children: React.ReactNode;
}>) {
 const user = await getUser();
 if (user) {
  redirect(`${securedPath}/dashboard`); // Immediately redirect if logged in
 }
 return (
  <div className="container m-auto flex justify-center items-center min-h-dvh">
   <div className="w-full max-w-sm m-auto">{children}</div>
  </div>
 );
}
