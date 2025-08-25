import { cn } from "@/lib/utils";
import Image from "next/image";

interface ImgProps {
 src: string;
 alt: string;
 className: string;
}

const Img = ({ src, className, alt, ...props }: ImgProps) => {
 return (
  <div
   className={cn(
    "w-full h-full rounded-md overflow-hidden relative",
    className
   )}
   {...props}>
   <Image
    src={src}
    alt={alt}
    fill
    sizes="(max-width: 768px) 100vw, 50vw"
    className="object-cover object-center"
    priority
   />
  </div>
 );
};

export default Img;
