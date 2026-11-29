import { stripeGateway } from "./stripe";
import { paypalGateway } from "./paypal";
import { squareGateway } from "./square";
import { bankTransferGateway } from "./bankTransfer";

const gateways = { STRIPE: stripeGateway, PAYPAL: paypalGateway, SQUARE: squareGateway, BANK_TRANSFER: bankTransferGateway };
export function getPaymentGateway(provider) {
  if (!Object.hasOwn(gateways, provider)) throw new Error("Unsupported provider");
  return gateways[provider];
}
export function availableProviders() {
  const env = process.env;
  return [
    ...(env.STRIPE_SECRET_KEY && env.STRIPE_WEBHOOK_SECRET && env.NEXT_PUBLIC_APP_URL ? ["STRIPE"] : []),
    ...(env.PAYPAL_CLIENT_ID && env.PAYPAL_CLIENT_SECRET && env.NEXT_PUBLIC_APP_URL ? ["PAYPAL"] : []),
    ...(env.SQUARE_ACCESS_TOKEN && env.SQUARE_LOCATION_ID && env.SQUARE_WEBHOOK_SIGNATURE_KEY && env.SQUARE_WEBHOOK_URL && env.NEXT_PUBLIC_APP_URL ? ["SQUARE"] : []),
    ...(env.NODE_ENV !== "production" ? ["BANK_TRANSFER"] : []),
  ];
}
