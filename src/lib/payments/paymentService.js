import { prisma } from "@/lib/prisma";
import { getPaymentGateway } from "./index";

export async function initializePayment(order, payment) {
  if (payment.providerPaymentId || payment.checkoutUrl || payment.status !== "PENDING") return payment;
  if (order.status !== "PENDING") throw new Error("Order is not payable");
  const result = await getPaymentGateway(payment.provider).createPayment({ order, payment });
  // All gateway requests use the same payment ID as their idempotency key.
  await prisma.payment.updateMany({ where: { id: payment.id, status: "PENDING", providerPaymentId: null, checkoutUrl: null }, data: {
    providerPaymentId: result.providerPaymentId ?? null,
    providerOrderId: result.providerOrderId ?? null,
    providerLinkId: result.providerLinkId ?? null,
    checkoutUrl: result.checkoutUrl ?? null,
    status: result.status,
  } });
  return prisma.payment.findUniqueOrThrow({ where: { id: payment.id } });
}
