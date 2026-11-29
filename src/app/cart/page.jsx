import Link from "next/link";
import { currentUser } from "@/lib/auth";
import CartView from "@/components/CartView";
import { availableProviders } from "@/lib/payments";
export const dynamic = "force-dynamic";
export default async function CartPage() {
  const user = await currentUser();
  return <>
    <div className="mx-auto max-w-3xl px-8 pt-6">{user ? <p>Checking out as {user.email}. Orders are saved to your account.</p> : <p>Checking out as a guest. <Link className="text-blue-500" href="/login?next=/cart">Sign in</Link> or <Link className="text-blue-500" href="/register?next=/cart">register</Link> to save your orders.</p>}</div>
    <CartView providers={availableProviders()} />
  </>;
}
