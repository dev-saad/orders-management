import Link from "next/link";
import { AuthButton } from "./auth-button";

const Header = () => {
 return (
  <header className="border-b border-b-foreground/10">
   <nav className="container w-full flex justify-between items-center h-16 text-sm">
    <Link href={"/"} className="font-medium">
     Orders Management
    </Link>
    <AuthButton />
   </nav>
  </header>
 );
};

export default Header;
