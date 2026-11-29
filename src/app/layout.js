import AccountNav from "@/components/AccountNav";
import Link from "next/link";
import StoreProvider from "@/components/StoreProvider";
import "./globals.css";
export const metadata = { title: "Redux Store", description: "Demo e-commerce store" };
export default function RootLayout({ children }) {
  return <html lang="en"><body><StoreProvider>
    <header className="flex flex-wrap items-center justify-between gap-4 border-b p-4 sm:p-6"><Link href="/" className="font-bold">Redux Store</Link><AccountNav /></header>
    {children}
  </StoreProvider></body></html>;
}
