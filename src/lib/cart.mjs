import { SHOP } from "./shop.mjs";
export const cartTotal = items => items.reduce((sum, item) => sum + item.price * item.quantity, 0);
export const money = cents => `$${(cents / 100).toFixed(2)}`;
export const quantity = n => Number.isFinite(n) ? Math.max(1, Math.min(SHOP.maxQuantity, Math.trunc(n))) : 1;
export function add(items, product) {
  const existing = items.find(i => i.id === product.id);
  if (existing) return change(items, product.id, existing.quantity + 1);
  if (items.length >= SHOP.maxCartItems) return items;
  const { id, name, price } = product;
  return [...items, { id, name, price, quantity: 1 }];
}
export function change(items, id, n) {
  const q = quantity(n);
  return items.map(i => i.id === id && i.quantity !== q ? { ...i, quantity: q } : i);
}
export function clean(items) {
  if (!Array.isArray(items)) return [];
  const unique = new Map();
  for (const i of items) {
    if (i && typeof i.id === "string" && typeof i.name === "string" && Number.isSafeInteger(i.price) && i.price >= 0 && Number.isFinite(i.quantity)) unique.set(i.id, { id: i.id, name: i.name, price: i.price, quantity: quantity(i.quantity) });
  }
  return [...unique.values()].slice(0, SHOP.maxCartItems);
}
