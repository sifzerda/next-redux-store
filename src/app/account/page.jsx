import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { money } from "@/lib/cart.mjs";
export default async function Account({ searchParams }) {
  const user = await currentUser();
  if (!user) redirect("/login");
  const { before } = await searchParams;
  const orders = await prisma.order.findMany({ where: { userId: user.id, ...(typeof before === "string" ? { id: { lt: before } } : {}) }, orderBy: { id: "desc" }, take: 21, include: { items: { include: { product: { select: { name: true } } } }, payments: { select: { provider: true, status: true } } } });
  const more = orders.length > 20;
  const page = orders.slice(0,20);
  return <main className="mx-auto max-w-3xl p-8 space-y-6">
    <h1 className="text-3xl font-bold">My Account</h1><p>{user.email}</p>
    <h2 className="text-2xl font-semibold">Order history</h2>
    {!page.length && <p>No orders yet. <Link className="text-blue-500" href="/">Browse products</Link></p>}
    {page.map(order => <article key={order.id} className="rounded border p-5 space-y-2">
      <div className="flex flex-wrap justify-between gap-2"><strong>{new Date(order.createdAt).toLocaleDateString("en-AU")}</strong><strong>{order.status}</strong></div>
      <p className="break-all text-sm">Order {order.id}</p>
      {order.items.map(item => <div key={item.id} className="flex justify-between gap-2"><span>{item.product.name} × {item.quantity}</span><span>{money(item.unitPrice * item.quantity)}</span></div>)}
      <p>{order.payments.map(p => `${p.provider}: ${p.status}`).join(", ")}</p><p className="font-bold">Total: {money(order.total)} {order.currency.toUpperCase()}</p>
    </article>)}
    {more && <Link href={`/account?before=${encodeURIComponent(page.at(-1).id)}`} className="text-blue-500">Older orders</Link>}
    {before && <Link href="/account" className="block text-blue-500">Latest orders</Link>}
  </main>;
}
