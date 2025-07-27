import { getUser } from "@/lib/supabase/actions/server/user";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { AuthButton } from "../auth/auth-button";
import { buttonVariants } from "../ui/button";

const Header = async () => {
 const user = await getUser();
 return (
  <header className="border-b border-b-foreground/10">
   <nav className="container py-0 w-full flex justify-between items-center h-16 text-sm">
    <Link href={"/"} className="font-medium">
     OM
    </Link>
    {user && (
     <div>
      <Link
       href="/"
       className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
       Orders
      </Link>
      <Link
       href="/products"
       className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
       Products
      </Link>
     </div>
    )}
    <AuthButton />
   </nav>
  </header>
 );
};

export default Header;
