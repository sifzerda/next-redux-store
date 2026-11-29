"use client";
import { useRef, useState } from "react";
import { useCartItems, useCartActions, useCartReady } from "@/store/cart";
import PaymentMethodSelector from "./PaymentMethodSelector";
import { cartTotal, money } from "@/lib/cart.mjs";

export default function CartView({ providers }) {
  const items = useCartItems();
  const { removeItem, setQuantity, clearCart } = useCartActions();
  const ready = useCartReady();
  const [provider, setProvider] = useState(providers[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [payment, setPayment] = useState(null);
  const attempt = useRef(null);
  const lock = useRef(false);
  async function request(url, body) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true); setError("");
    try {
      const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Payment failed");
      if (data.checkoutUrl) { window.location.assign(data.checkoutUrl); return; }
      setPayment(previous => ({ ...previous, ...data }));
      if (data.status === "SUCCEEDED") clearCart();
    } catch (err) { setError(err.message); }
    finally { lock.current = false; setBusy(false); }
  }
  function checkout() {
    const payload = { provider, items: items.map(({ id, quantity }) => ({ id, quantity })).sort((a,b) => a.id.localeCompare(b.id)) };
    const signature = JSON.stringify(payload);
    if (attempt.current?.signature !== signature) attempt.current = { signature, key: crypto.randomUUID() };
    return request("/api/checkout", { ...payload, idempotencyKey: attempt.current.key });
  }
  if (!ready) return <p className="p-8">Loading cart…</p>;
  return <section className="mx-auto max-w-3xl p-8">
    <h1 className="mb-6 text-3xl font-bold">Your Cart</h1>
    {!items.length && !payment && <p>Your cart is empty.</p>}
    {items.map(item => <div key={item.id} className="flex items-center justify-between gap-4 border-b py-4">
      <div><h2 className="font-semibold">{item.name}</h2><p>{money(item.price)}</p></div>
      <div className="flex items-center gap-3">
        <input aria-label={`Quantity for ${item.name}`} type="number" min="1" max="20" value={item.quantity} disabled={busy || !!payment} onChange={e => setQuantity(item.id, Number(e.target.value))} className="w-16 rounded border p-2" />
        <button disabled={busy || !!payment} onClick={() => removeItem(item.id)} className="text-red-500 disabled:opacity-50">Remove</button>
      </div>
    </div>)}
    {!!items.length && !payment && <div className="mt-6 space-y-6">
      <p className="text-xl font-bold">Total: {money(cartTotal(items))} AUD</p>
      <PaymentMethodSelector providers={providers} value={provider} onChange={setProvider} disabled={busy} />
      <button disabled={busy} onClick={checkout} className="w-full rounded-lg bg-blue-600 p-3 font-semibold text-white disabled:opacity-50">{busy ? "Processing…" : "Proceed to Payment"}</button>
    </div>}
    {error && <p role="alert" className="mt-4 text-red-500">{error}</p>}
    {payment && <div className="mt-6 rounded-lg border p-6">
      <h2 className="text-xl font-semibold">{payment.status === "SUCCEEDED" ? "Payment successful!" : payment.status === "PENDING" && payment.provider === "BANK_TRANSFER" ? "Awaiting Bank Transfer (Demo)" : `Payment: ${payment.status}`}</h2>
      <p className="mt-2 text-sm">Order ID: {payment.orderId}</p>
      {payment.provider === "BANK_TRANSFER" && payment.status === "PENDING" && process.env.NODE_ENV === "development" && <button disabled={busy} className="mt-4 rounded bg-green-600 p-3 text-white" onClick={() => request(`/api/payments/${payment.paymentId}/simulate`, {})}>Simulate Payment Received</button>}
      {payment.status !== "PROCESSING" && <button className="mt-4 block text-blue-500" disabled={busy} onClick={() => { setPayment(null); if (payment.status !== "PENDING") attempt.current = null; }}>Return to cart</button>}
    </div>}
  </section>;
}
