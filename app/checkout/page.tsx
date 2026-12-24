"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft } from "@fortawesome/free-solid-svg-icons";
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
  const [riders, setRiders] = useState<{id:string;name:string;vehicleType:string|null;rating:number;reviewCount:number}[]>([]);
  const [riderId, setRiderId] = useState("");
  const [ridersLoading, setRidersLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [paymentResult, setPaymentResult] = useState<"success" | "failed" | "">("");
  const [orderNumber, setOrderNumber] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const result = params.get("payment");
    if (result === "success" || params.get("order_placed") === "true") {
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
    fetch("/api/customer/riders", { cache: "no-store" }).then(async response => { const data = await response.json(); if (!response.ok) throw new Error(data.error || "Could not load available riders."); return data; }).then(data => { setRiders(data.riders || []); if (data.riders?.length) setRiderId(data.riders[0].id); }).catch(err => setError(err instanceof Error ? err.message : "Could not load available riders.")).finally(() => setRidersLoading(false));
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
  const delivery = lines.length ? (lines[0].deliveryFee ?? 500) : 0;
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
          recipient: name, phone, addressLine: address, area, notes, riderId,
          items: lines.map(line => ({ itemId: line.itemId, quantity: line.quantity }))
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to continue to payment.");
      if (!data.success || !data.orderNumber) throw new Error("Your order could not be confirmed. Please try again.");
      saveCart([]);
      setLines([]);
      setOrderNumber(data.orderNumber);
      setPaymentResult("success");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setBusy(false);
    }
  };

  if (paymentResult === "success") return <main className="ordering-page"><div className="container checkout-success"><div>✓</div><span className="order-kicker">ORDER PLACED</span><h1>Thank you, {name.split(" ")[0] || "there"}.</h1><p>Your order {orderNumber ? <strong>{orderNumber}</strong> : ""} has been sent to the restaurant. You can pay directly on delivery. No online payment is required right now.</p><Link href="/customer" className="order-primary-link">Track my order</Link></div></main>;

  return <main className="ordering-page">
    <header className="order-topbar"><div className="container order-topbar-inner"><Link href="/cart" className="order-back"><FontAwesomeIcon icon={faArrowLeft}/> Back to cart</Link><span className="order-brand">cravely<span>.</span></span></div></header>
    <div className="container checkout-layout">
      <section><span className="order-kicker">CHECKOUT · PAY ON DELIVERY</span><h1 className="cart-title">Delivery details</h1><p className="cart-subtitle">Where should we bring your food?</p>
        {paymentResult === "failed" && <div className="form-error" role="alert">Payment was not completed or could not be verified. Your cart is still saved. You can try again.</div>}
        {error && <div className="form-error" role="alert">{error}</div>}
        {!lines.length ? <div className="cart-empty"><h2>Your cart is empty</h2><p>Add food from a restaurant before checking out.</p><Link href="/customer" className="order-primary-link">Explore restaurants</Link></div> :
        <form className="checkout-form" onSubmit={submit}>
          <label>Full name<input required minLength={2} value={name} onChange={e=>setName(e.target.value)} placeholder="Enter your full name"/></label>
          {email && <p className="auth-muted">Order updates will be associated with {email}</p>}
          <label>Phone number<input required type="tel" minLength={7} value={phone} onChange={e=>setPhone(e.target.value)} placeholder="e.g. 08012345678"/></label>
          <label>Street address<input required minLength={5} value={address} onChange={e=>setAddress(e.target.value)} placeholder="House number and street name"/></label>
          <label>Area in Ibadan<input required minLength={2} value={area} onChange={e=>setArea(e.target.value)} placeholder="e.g. Bodija, UI, Challenge"/></label>
          <label>Choose your delivery rider<select required value={riderId} onChange={e=>setRiderId(e.target.value)} disabled={ridersLoading || !riders.length}><option value="">{ridersLoading ? "Finding available riders…" : riders.length ? "Select a rider" : "No riders available right now"}</option>{riders.map(rider=><option key={rider.id} value={rider.id}>{rider.name} · {rider.vehicleType || "Delivery rider"} · {rider.reviewCount ? "★ "+rider.rating+" ("+rider.reviewCount+" reviews)" : "New rider"}</option>)}</select></label>
          {!ridersLoading && !riders.length && <p className="form-error">There are no riders online right now. Please try again shortly.</p>}
          <label>Delivery notes <span>(optional)</span><textarea value={notes} onChange={e=>setNotes(e.target.value)} maxLength={500} placeholder="Landmark or instructions for the rider"/></label>
          <button className="order-primary-button" disabled={busy || !lines.length || !riderId || ridersLoading || !riders.length}>{busy ? "Placing your order…" : "Place order · Pay on delivery"}</button>
          <p className="checkout-disclaimer">No online payment is required at the moment. Pay for your order when it arrives.</p>
        </form>}
      </section>
      {!!lines.length && <aside className="cart-summary"><h2>Order summary</h2>{lines.map(line=><div className="checkout-line" key={line.itemId}><span>{line.quantity} × {line.name}</span><strong>₦{(line.price*line.quantity).toLocaleString("en-NG")}</strong></div>)}<div><span>Subtotal</span><strong>₦{subtotal.toLocaleString("en-NG")}</strong></div><div><span>Delivery</span><strong>₦{delivery.toLocaleString("en-NG")}</strong></div><div className="cart-total"><span>Total</span><strong>₦{total.toLocaleString("en-NG")}</strong></div><p>Delivery fee currently set at ₦500 per order.</p></aside>}
    </div>
  </main>;
}
