import CartView from "@/components/CartView";
import { availableProviders } from "@/lib/payments";
export const dynamic = "force-dynamic";
export default function CartPage() {
  return <CartView providers={availableProviders()} />;
}
