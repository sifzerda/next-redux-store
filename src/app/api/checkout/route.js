import { currentUser } from "@/lib/auth";
import { z } from "zod";
import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { availableProviders } from "@/lib/payments";
import { initializePayment } from "@/lib/payments/paymentService";

export const runtime = "nodejs";
const schema = z.object({
  idempotencyKey: z.string().uuid(),
  provider: z.enum(["STRIPE", "PAYPAL", "SQUARE", "BANK_TRANSFER"]),
  items: z.array(z.object({ id: z.string().min(1), quantity: z.number().int().min(1).max(20) })).min(1).max(50),
}).refine(({ items }) => new Set(items.map(i => i.id)).size === items.length);
const fail = (error, status) => Response.json({ error }, { status });
const include = { payments: true, items: { include: { product: true } } };

export async function POST(request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail("Invalid checkout request", 400);
  const { idempotencyKey, provider, items } = parsed.data;
  if (!availableProviders().includes(provider)) return fail("Payment method not configured", 503);
  const checkoutHash = createHash("sha256").update(JSON.stringify({ provider, items: [...items].sort((a,b) => a.id.localeCompare(b.id)) })).digest("hex");
  try {
    const userId = (await currentUser(request))?.id ?? null;
    let order = await prisma.order.findUnique({ where: { idempotencyKey }, include });
    if (!order) {
      const products = await prisma.product.findMany({ where: { id: { in: items.map(i => i.id) }, active: true } });
      if (products.length !== items.length) return fail("Product unavailable", 400);
      const prices = new Map(products.map(p => [p.id, p.price]));
      const lines = items.map(({ id, quantity }) => ({ productId: id, quantity, unitPrice: prices.get(id) }));
      const total = lines.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
      try {
        order = await prisma.order.create({ data: { idempotencyKey, checkoutHash, userId, total, items: { create: lines }, payments: { create: { provider, amount: total } } }, include });
      } catch (error) {
        if (error.code !== "P2002") throw error;
        order = await prisma.order.findUnique({ where: { idempotencyKey }, include });
      }
    }
    if (!order || order.userId !== userId || order.checkoutHash !== checkoutHash) return fail("Checkout conflict", 409);
    const payment = order.payments.find(p => p.provider === provider);
    if (!payment) return fail("Existing checkout requires review", 409);
    const result = await initializePayment(order, payment);
    return Response.json({ orderId: order.id, paymentId: result.id, provider, status: result.status, checkoutUrl: result.status === "PROCESSING" ? result.checkoutUrl : null });
  } catch (error) {
    console.error("Checkout failed", error.message);
    return fail("Checkout unavailable. Retry the same checkout.", 503);
  }
}
