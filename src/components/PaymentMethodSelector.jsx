const labels = { STRIPE: "Credit / Debit Card (Stripe)", PAYPAL: "PayPal", SQUARE: "Square", BANK_TRANSFER: "Bank Transfer (Demo)" };
export default function PaymentMethodSelector({ providers, value, onChange, disabled }) {
  return <fieldset disabled={disabled} className="space-y-3">
    <legend className="text-lg font-semibold">Payment Method</legend>
    {providers.map(id => <label key={id} className="flex cursor-pointer items-center gap-3 rounded-lg border p-4">
      <input type="radio" name="paymentMethod" checked={value === id} onChange={() => onChange(id)} />{labels[id]}
    </label>)}
  </fieldset>;
}
