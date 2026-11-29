import { currentUser } from "@/lib/auth";
// src/app/api/payments/[paymentId]/simulate/route.js

import { prisma } from "@/lib/prisma";
import { confirmPayment } from "@/lib/payments/confirmPayment";

export async function POST(request, { params }) {
  if (process.env.NODE_ENV !== "development") {
    return Response.json(
      { error: "Not available" },
      { status: 404 }
    );
  }

  // Restrict this local demo endpoint to the local host.
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");

  let local = false;
  try {
    const url = new URL(origin);
    local = url.host === host && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  } catch {}
  if (!local) {
    return Response.json(
      { error: "Forbidden" },
      { status: 403 }
    );
  }

  const { paymentId } = await params;

  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: { order: { select: { userId: true } } },
  });

  if (!payment || (payment.order.userId && payment.order.userId !== (await currentUser(request))?.id) || payment.provider !== "BANK_TRANSFER") {
    return Response.json(
      { error: "Bank transfer not found" },
      { status: 404 }
    );
  }

  try {
    const result = await confirmPayment(paymentId, true);

    return Response.json({
      paymentId: result.id,
      status: result.status,
    });
  } catch (error) {
    return Response.json(
      { error: error.message },
      { status: 409 }
    );
  }
}
