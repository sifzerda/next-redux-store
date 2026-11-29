import { currentUser } from "@/lib/auth";
import { sameOrigin } from "@/lib/security";
// src/app/api/payments/paypal/capture/route.js

import { z } from "zod";
import { capturePayPalPayment } from "@/lib/payments/capturePayPal";

const schema = z.object({
  paymentId: z.string().min(1).max(128),
  token: z.string().min(1).max(128),
});

export async function POST(request) {
  if (!sameOrigin(request)) return Response.json({ error: "Forbidden" }, { status: 403 });
  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);

    if (!parsed.success) {
      return Response.json(
        { error: "Invalid payment ID" },
        { status: 400 }
      );
    }

    const payment = await capturePayPalPayment(
      parsed.data.paymentId, parsed.data.token, (await currentUser(request))?.id ?? null
    );

    return Response.json({
      paymentId: payment.id,
      status: payment.status,
      orderId: payment.orderId,
    });
  } catch (error) {
    console.error("PayPal capture failed:", error);

    return Response.json(
      { error: "Unable to capture PayPal payment" },
      { status: 500 }
    );
  }
}

