// src/lib/payments/stripe.js

import Stripe from "stripe";

let stripe;
export function getStripe() {
  return stripe ??= new Stripe(process.env.STRIPE_SECRET_KEY);
}

export const stripeGateway = {
  async createPayment({ order, payment }) {
    const session = await getStripe().checkout.sessions.create(
      {
        mode: "payment",

        client_reference_id: order.id,

        metadata: {
          orderId: order.id,
          paymentId: payment.id,
        },

        line_items: [...order.items.map((item) => ({
          price_data: {
            currency: order.currency,
            unit_amount: item.unitPrice,
            product_data: {
              name: item.productName ?? item.product.name,
            },
          },
          quantity: item.quantity,
        })), ...(order.shippingCost ? [{price_data:{currency:order.currency,unit_amount:order.shippingCost,product_data:{name:"Shipping"}},quantity:1}] : [])],

        success_url:
          `${process.env.NEXT_PUBLIC_APP_URL}/success?session_id={CHECKOUT_SESSION_ID}`,

        cancel_url:
          `${process.env.NEXT_PUBLIC_APP_URL}/cart`,
      },
      {
        idempotencyKey: `payment-${payment.id}`,
      }
    );

    return {
      providerPaymentId: session.id,
      checkoutUrl: session.url,
      status: "PROCESSING",
    };
  },

  async getPaymentStatus({ payment }) {
    const session = await getStripe().checkout.sessions.retrieve(
      payment.providerPaymentId
    );

    return session.payment_status;
  },
};


