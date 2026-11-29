export const SHOP = Object.freeze({currency:'aud', pageSize:12, lowStock:5, freeShipping:15000, standardShipping:990, expressShipping:1990, maxQuantity:20, maxCartItems:50});
export const SHIPPING = ['STANDARD','EXPRESS','FREE'];
export function shippingCost(method, subtotal) {
  if (method === 'FREE' && subtotal >= SHOP.freeShipping) return 0;
  if (method === 'STANDARD') return SHOP.standardShipping;
  if (method === 'EXPRESS') return SHOP.expressShipping;
  throw new Error('Shipping option unavailable');
}
export const productName = p => p.variant ? `${p.name} — ${p.variant}` : p.name;
export const nextFulfillment = status => ({PENDING:'PROCESSING',PROCESSING:'SHIPPED',SHIPPED:'DELIVERED'})[status] ?? null;
export const canReturn = order => order.status === 'PAID' && order.fulfillment === 'DELIVERED';
