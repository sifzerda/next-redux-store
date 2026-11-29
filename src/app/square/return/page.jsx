import Link from "next/link";
import { prisma } from "@/lib/prisma";
export const dynamic = "force-dynamic";
export default async function SquareReturn({ searchParams }) {
  const { paymentId } = await searchParams;
  const payment = typeof paymentId === "string" ? await prisma.payment.findFirst({ where: { id: paymentId, provider: "SQUARE" } }) : null;
  return <main className="mx-auto max-w-2xl p-8">
    <h1 className="text-3xl font-bold">Square Payment</h1>
    <p className="mt-4">{payment?.status === "SUCCEEDED" ? "Payment confirmed." : payment ? "Awaiting confirmation. Refresh to check." : "Payment not found."}</p>
    <Link href="/" className="mt-6 inline-block text-blue-500">Return to Store</Link>
  </main>;
}
