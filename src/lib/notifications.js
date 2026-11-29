// Durable outbox. The transport is an authenticated HTTPS email-relay endpoint.
export async function queueNotification(tx, order, kind) {
  if (!order.contactEmail) return;
  const subject = kind === 'ORDER_PAID' ? 'Order confirmed' : 'Your order has shipped';
  const body = `${subject}: ${order.id}${order.trackingNumber ? `\nTracking: ${order.trackingNumber}` : ''}`;
  await tx.notification.upsert({where:{orderId_kind:{orderId:order.id,kind}},create:{orderId:order.id,kind,recipient:order.contactEmail,subject,body},update:{}});
}
