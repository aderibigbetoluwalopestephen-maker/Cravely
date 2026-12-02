"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft, faLock } from "@fortawesome/free-solid-svg-icons";
import type { CartLine } from "../../lib/demo-menu";
import { readCart, cartSubtotal, saveCart } from "../../lib/cart";

export default function CheckoutPage() {
  const router = useRouter();
  const [lines, setLines] = useState<CartLine[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [area, setArea] = useState("");
  const [notes, setNotes] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [paymentResult, setPaymentResult] = useState<"success" | "failed" | "">("");
  const [orderNumber, setOrderNumber] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const result = params.get("payment");
    if (result === "success") {
      setPaymentResult("success");
      setOrderNumber(params.get("order") || "");
      saveCart([]);
      setLines([]);
    } else if (result === "failed") {
      setPaymentResult("failed");
      setLines(readCart());
    } else {
      setLines(readCart());
    }
    fetch("/api/customer/workspace", { cache: "no-store" })
      .then(async response => { if (!response.ok) return null; return response.json(); })
      .then(data => {
        if (!data?.profile) return;
        setName(data.profile.fullName || "");
        setPhone(data.profile.phone || "");
        setEmail(data.profile.email || "");
        const latest = data.addresses?.[0];
        if (latest) {
          setAddress(latest.addressLine || "");
          setArea(latest.area || "");
          setPhone(latest.phone || data.profile.phone || "");
        }
      }).catch(() => {});
  }, []);

  const subtotal = cartSubtotal(lines);
  const delivery = lines.length ? 500 : 0;
  const total = subtotal + delivery;
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!lines.length || busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/customer/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipient: name, phone, addressLine: address, area, notes,
          items: lines.map(line => ({ itemId: line.itemId, quantity: line.quantity }))
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to continue to payment.");
      if (!data.authorizationUrl) throw new Error("Paystack did not return a payment link.");
      window.location.assign(data.authorizationUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setBusy(false);
    }
  };

  if (paymentResult === "success") return <main className="ordering-page"><div className="container checkout-success"><div>✓</div><span className="order-kicker">PAYMENT CONFIRMED</span><h1>Thank you, {name.split(" ")[0] || "there"}.</h1><p>Your payment was verified successfully. Your order {orderNumber ? <strong>{orderNumber}</strong> : ""} has been sent to the restaurant.</p><Link href="/customer" className="order-primary-link">Track my order</Link></div></main>;

  return <main className="ordering-page">
    <header className="order-topbar"><div className="container order-topbar-inner"><Link href="/cart" className="order-back"><FontAwesomeIcon icon={faArrowLeft}/> Back to cart</Link><span className="order-brand">cravely<span>.</span></span></div></header>
    <div className="container checkout-layout">
      <section><span className="order-kicker">SECURE CHECKOUT</span><h1 className="cart-title">Delivery details</h1><p className="cart-subtitle">Where should we bring your food?</p>
        {paymentResult === "failed" && <div className="form-error" role="alert">Payment was not completed or could not be verified. Your cart is still saved. You can try again.</div>}
        {error && <div className="form-error" role="alert">{error}</div>}
        {!lines.length ? <div className="cart-empty"><h2>Your cart is empty</h2><p>Add food from a restaurant before checking out.</p><Link href="/customer" className="order-primary-link">Explore restaurants</Link></div> :
        <form className="checkout-form" onSubmit={submit}>
          <label>Full name<input required minLength={2} value={name} onChange={e=>setName(e.target.value)} placeholder="Enter your full name"/></label>
          {email && <p className="auth-muted">Payment receipt will be sent to {email}</p>}
          <label>Phone number<input required type="tel" minLength={7} value={phone} onChange={e=>setPhone(e.target.value)} placeholder="e.g. 08012345678"/></label>
          <label>Street address<input required minLength={5} value={address} onChange={e=>setAddress(e.target.value)} placeholder="House number and street name"/></label>
          <label>Area in Ibadan<input required minLength={2} value={area} onChange={e=>setArea(e.target.value)} placeholder="e.g. Bodija, UI, Challenge"/></label>
          <label>Delivery notes <span>(optional)</span><textarea value={notes} onChange={e=>setNotes(e.target.value)} maxLength={500} placeholder="Landmark or instructions for the rider"/></label>
          <button className="order-primary-button" disabled={busy || !lines.length}><FontAwesomeIcon icon={faLock}/> {busy ? "Connecting to Paystack…" : "Continue to secure payment"}</button>
          <p className="checkout-disclaimer">You will be redirected to Paystack to complete payment securely. Your order is sent to the restaurant only after payment is verified.</p>
        </form>}
      </section>
      {!!lines.length && <aside className="cart-summary"><h2>Order summary</h2>{lines.map(line=><div className="checkout-line" key={line.itemId}><span>{line.quantity} × {line.name}</span><strong>₦{(line.price*line.quantity).toLocaleString("en-NG")}</strong></div>)}<div><span>Subtotal</span><strong>₦{subtotal.toLocaleString("en-NG")}</strong></div><div><span>Delivery</span><strong>₦{delivery.toLocaleString("en-NG")}</strong></div><div className="cart-total"><span>Total</span><strong>₦{total.toLocaleString("en-NG")}</strong></div><p>Delivery fee currently set at ₦500 per order.</p></aside>}
    </div>
  </main>;
}
