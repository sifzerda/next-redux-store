"use client";
import { useEffect, useRef } from "react";
import { Provider } from "react-redux";
import { makeStore } from "@/store";
import { hydrateCart } from "@/store/cartSlice";
export default function StoreProvider({ children }) {
  const ref = useRef(null);
  if (!ref.current) ref.current = makeStore();
  const store = ref.current;
  useEffect(() => {
    let saved = [];
    try { saved = JSON.parse(localStorage.getItem("redux-cart") || "[]"); } catch {}
    store.dispatch(hydrateCart(saved));
    let previous = store.getState().cart.items;
    return store.subscribe(() => {
      const items = store.getState().cart.items;
      if (items === previous) return;
      previous = items;
      try { localStorage.setItem("redux-cart", JSON.stringify(items)); } catch {}
    });
  }, [store]);
  return <Provider store={store}>{children}</Provider>;
}
