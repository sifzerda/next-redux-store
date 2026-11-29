"use client";
import { useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import * as actions from "./cartSlice";
export const useCartItems = () => useSelector(s => s.cart.items);
export const useCartReady = () => useSelector(s => s.cart.ready);
export function useCartActions() {
  const dispatch = useDispatch();
  return useMemo(() => ({ addItem: p => dispatch(actions.addItem(p)), removeItem: id => dispatch(actions.removeItem(id)), setQuantity: (id, quantity) => dispatch(actions.setQuantity({ id, quantity })), clearCart: () => dispatch(actions.clearCart()) }), [dispatch]);
}
