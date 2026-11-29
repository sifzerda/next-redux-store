import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { logout } from "@/app/auth/actions";
export default async function AccountNav() {
  const user = await currentUser();
  return <nav className="flex flex-wrap items-center gap-4">
    <Link href="/cart">Shopping Cart</Link>
    {user ? <><Link href="/account">My Account</Link><form action={logout}><button>Sign out</button></form></> : <><Link href="/login">Sign in</Link><Link href="/register">Register</Link></>}
  </nav>;
}
