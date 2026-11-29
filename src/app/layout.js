import Link from "next/link";
import StoreProvider from "@/components/StoreProvider";
import "./globals.css";
export const metadata = { title: "Redux Store", description: "Demo e-commerce store" };
export default function RootLayout({ children }) {
  return <html lang="en"><body><StoreProvider>
    <header className="flex justify-between border-b p-6"><Link href="/" className="font-bold">Redux Store</Link><Link href="/cart">Shopping Cart</Link></header>
    {children}
  </StoreProvider></body></html>;
}
