import { createSlice } from "@reduxjs/toolkit";
import { add, change, clean } from "@/lib/cart.mjs";
const slice = createSlice({ name: "cart", initialState: { items: [], ready: false }, reducers: {
  addItem(s, a) { s.items = add(s.items, a.payload); },
  removeItem(s, a) { s.items = s.items.filter(i => i.id !== a.payload); },
  setQuantity(s, a) { s.items = change(s.items, a.payload.id, a.payload.quantity); },
  clearCart(s) { s.items = []; },
  hydrateCart(s, a) { s.items = clean(a.payload); s.ready = true; },
} });
export const { addItem, removeItem, setQuantity, clearCart, hydrateCart } = slice.actions;
export default slice.reducer;
