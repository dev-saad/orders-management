import { ThemeSwitcher } from "./theme-switcher";
import { P } from "./typography/P";

const Footer = () => {
 return (
  <footer className="w-full flex items-center justify-center border-t mx-auto text-center text-xs gap-8 py-10 print:hidden">
   <P>
    Powered by{" "}
    <a
     href="https://supabase.com/?utm_source=create-next-app&utm_medium=template&utm_term=nextjs"
     target="_blank"
     className="font-bold hover:underline"
     rel="noreferrer">
     Supabase
    </a>
   </P>
   <ThemeSwitcher />
  </footer>
 );
};

export default Footer;
