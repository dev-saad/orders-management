import TopProgressBar from "@/components/global/TopProgressBar";
import { defaultUrl } from "@/lib/config";
import { LoadingProvider } from "@/lib/loading";
import { SpeedInsights } from "@vercel/speed-insights/next";
import type { Metadata } from "next";
import { ThemeProvider } from "next-themes";
import { Geist } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

export const metadata: Metadata = {
 metadataBase: new URL(defaultUrl),
 title: "Next.js and Supabase Starter Kit",
 description: "The fastest way to build apps with Next.js and Supabase",
};

const geistSans = Geist({
 variable: "--font-geist-sans",
 display: "swap",
 subsets: ["latin"],
});

export default function RootLayout({
 children,
}: Readonly<{
 children: React.ReactNode;
}>) {
 return (
  <html lang="en" suppressHydrationWarning>
   <body className={`${geistSans.className} antialiased relative`}>
    <ThemeProvider
     attribute="class"
     defaultTheme="system"
     enableSystem
     disableTransitionOnChange>
     <LoadingProvider>
      <TopProgressBar />
      {children}
     </LoadingProvider>
     <Toaster richColors position="top-center" />
    </ThemeProvider>
    <SpeedInsights />
   </body>
  </html>
 );
}
