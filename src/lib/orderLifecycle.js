import { queueNotification } from './notifications.js';
export async function markPaid(tx, orderId) {
  const updated = await tx.order.updateMany({where:{id:orderId,status:'PENDING'},data:{status:'PAID',paidAt:new Date(),fulfillment:'PROCESSING'}});
  if (updated.count) await queueNotification(tx,await tx.order.findUniqueOrThrow({where:{id:orderId}}),'ORDER_PAID');
}
export async function releaseReservation(tx, orderId, status='CANCELLED') {
  const order = await tx.order.findUnique({where:{id:orderId},include:{items:true}});
  if (!order || order.status !== 'PENDING') return;
  const reserved = order.stockReserved;
  const result = await tx.order.updateMany({where:{id:orderId,status:'PENDING'},data:{status,stockReserved:false}});
  if (result.count && reserved) for (const line of order.items) await tx.product.update({where:{id:line.productId},data:{stock:{increment:line.quantity}}});
}
