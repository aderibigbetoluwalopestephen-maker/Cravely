"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { addCartItem, readCart } from "@/lib/cart";
import type { CartLine } from "@/lib/demo-menu";

type Role = "ADMIN" | "CUSTOMER" | "RESTAURANT" | "RIDER";
type Props = { role: Role; username: string };
type CustomerWorkspace = {
  profile: { id: string; fullName: string; email: string; username: string | null; phone: string | null; createdAt: string };
  addresses: { id: string; label: string | null; recipient: string; phone: string; addressLine: string; area: string; cityName: string; state: string }[];
  orders: { id: string; number: string; status: string; totalNaira: number; createdAt: string; restaurant: string; payment: string; items: { name: string; quantity: number; unitPriceNaira: number }[]; rider?: { name: string; phone: string | null; rating: number; reviewCount: number } | null; riderReview?: { rating: number; comment: string | null; createdAt: string } | null }[];
};
type LiveRestaurant = { id: string; slug: string; name: string; description: string | null; address: string; image: string | null; fee: number; menu: { id: string; name: string; description: string | null; category: string; price: number; image: string | null }[] };
type RiderJob = { id: string; number: string; status: string; restaurant: string; pickupAddress: string; dropAddress: string; recipient: string; phone: string; totalNaira: number; items: { quantity: number; name: string }[] };
type RiderWorkspace = { availableJobs: RiderJob[]; deliveries: RiderJob[]; rider: { available: boolean; vehicleType: string | null; rating: number; reviewCount: number } };
type ManagedRider = { id: string; userId: string; name: string; email: string; phone: string | null; vehicleType: string | null; available: boolean; approved: boolean; suspended: boolean; deliveries: number; createdAt: string };

const orderTrackingStages = [
  { key: "ACCEPTED", title: "Confirmed", description: "Restaurant has accepted your order." },
  { key: "PREPARING", title: "Preparing", description: "Your meal is being prepared." },
  { key: "READY_FOR_PICKUP", title: "Ready", description: "Your order is ready for rider pickup." },
  { key: "PICKED_UP", title: "On the way", description: "Your rider has picked up the order." },
  { key: "DELIVERED", title: "Delivered", description: "Your order has reached its destination." }
];
function orderStageIndex(status: string) {
  if (status === "PENDING") return -1;
  return orderTrackingStages.findIndex(stage => stage.key === status);
}

const meals = [
  { id: 1, name: "Smoky party jollof rice", restaurant: "Rice Republic", price: 4500, image: "https://images.unsplash.com/photo-1512058564366-18510be2db19?w=700&q=80", category: "Rice" },
  { id: 2, name: "Amala, ewedu & gbegiri", restaurant: "Mama's Kitchen", price: 3800, image: "https://images.unsplash.com/photo-1547592180-85f173990554?w=700&q=80", category: "Local" },
  { id: 3, name: "Grilled chicken platter", restaurant: "Grill District", price: 6500, image: "https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?w=700&q=80", category: "Grills" },
  { id: 4, name: "Classic beef burger", restaurant: "Bun & Beyond", price: 5200, image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=700&q=80", category: "Fast food" }
];

const roleDetails: Record<Role, { title: string; subtitle: string; links: string[] }> = {
  ADMIN: { title: "Platform overview", subtitle: "Manage Cravely operations and delivery rider accounts.", links: ["Rider management", "Overview", "Customers", "Restaurants", "Orders", "Payments", "Reports", "Settings"] },
  CUSTOMER: { title: "Your food corner", subtitle: "Find something delicious around Ibadan.", links: ["Discover food", "My orders", "Saved addresses", "Account"] },
  RESTAURANT: { title: "Restaurant workspace", subtitle: "Manage your menu and incoming orders.", links: ["Overview", "Orders", "Menu", "Availability", "Sales"] },
  RIDER: { title: "Rider workspace", subtitle: "Your deliveries and daily activity.", links: ["Available jobs", "My deliveries", "Earnings", "Profile"] }
};

export default function PortalDashboard({ role, username }: Props) {
  const details = roleDetails[role];
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [cartLines, setCartLines] = useState<CartLine[]>([]);
  const [liveRestaurants, setLiveRestaurants] = useState<LiveRestaurant[]>([]);
  const [restaurantsLoading, setRestaurantsLoading] = useState(false);
  const [restaurantsError, setRestaurantsError] = useState("");
  const [customerWorkspace, setCustomerWorkspace] = useState<CustomerWorkspace | null>(null);
  const [customerWorkspaceError, setCustomerWorkspaceError] = useState("");
  const [customerWorkspaceLoading, setCustomerWorkspaceLoading] = useState(false);
  const [reviewRatings, setReviewRatings] = useState<Record<string, number>>({});
  const [reviewBusy, setReviewBusy] = useState<string | null>(null);
  const [riderData, setRiderData] = useState<RiderWorkspace | null>(null);
  const [riderError, setRiderError] = useState("");
  const [riderLoading, setRiderLoading] = useState(false);
  const [riderBusy, setRiderBusy] = useState(false);
  const [managedRiders, setManagedRiders] = useState<ManagedRider[]>([]);
  const [riderAdminLoading, setRiderAdminLoading] = useState(false);
  const [riderAdminError, setRiderAdminError] = useState("");
  const [riderAdminBusy, setRiderAdminBusy] = useState(false);
  const [newRider, setNewRider] = useState({ fullName: "", email: "", username: "", phone: "", vehicleType: "Motorcycle", password: "" });
  const [profileForm, setProfileForm] = useState({ fullName: "", username: "", phone: "" });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState("");
  const emptyAddress = { label: "Home", recipient: "", phone: "", addressLine: "", area: "", cityName: "Ibadan", state: "Oyo" };
  const [addressForm, setAddressForm] = useState(emptyAddress);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [addressSaving, setAddressSaving] = useState(false);
  const [addressError, setAddressError] = useState("");

  useEffect(() => {
    const refreshCart = () => setCartLines(readCart());
    refreshCart();
    window.addEventListener("cravely-cart-updated", refreshCart);
    return () => window.removeEventListener("cravely-cart-updated", refreshCart);
  }, []);
  useEffect(() => {
    if (role !== "CUSTOMER") return;
    let active = true;
    setRestaurantsLoading(true);
    fetch("/api/customer/restaurants", { cache: "no-store" })
      .then(async response => { const data = await response.json(); if (!response.ok) throw new Error(data.error || "Could not load restaurants."); return data; })
      .then(data => { if (active) setLiveRestaurants(data.restaurants || []); })
      .catch(error => { if (active) setRestaurantsError(error instanceof Error ? error.message : "Could not load restaurants."); })
      .finally(() => { if (active) setRestaurantsLoading(false); });
    return () => { active = false; };
  }, [role]);
  useEffect(() => {
    if (role !== "CUSTOMER") return;
    let active = true;
    const refresh = () => fetch("/api/customer/workspace", { cache: "no-store" })
      .then(async response => { const data = await response.json(); if (!response.ok) throw new Error(data.error || "Could not load your account."); return data; })
      .then(data => { if (active) { setCustomerWorkspace(data); setProfileForm({ fullName: data.profile.fullName || "", username: data.profile.username || "", phone: data.profile.phone || "" }); setCustomerWorkspaceError(""); } })
      .catch(error => { if (active) setCustomerWorkspaceError(error instanceof Error ? error.message : "Could not load your account."); })
      .finally(() => { if (active) setCustomerWorkspaceLoading(false); });
    setCustomerWorkspaceLoading(true);
    void refresh();
    const timer = window.setInterval(() => { void refresh(); }, 20000);
    return () => { active = false; window.clearInterval(timer); };
  }, [role]);
  useEffect(() => {
    if (role !== "ADMIN") return;
    let active = true;
    const load = () => fetch("/api/admin/riders", { cache: "no-store" })
      .then(async response => { const data = await response.json(); if (!response.ok) throw new Error(data.error || "Unable to load riders."); return data; })
      .then(data => { if (active) { setManagedRiders(data.riders || []); setRiderAdminError(""); } })
      .catch(error => { if (active) setRiderAdminError(error instanceof Error ? error.message : "Unable to load riders."); })
      .finally(() => { if (active) setRiderAdminLoading(false); });
    setRiderAdminLoading(true); void load();
    const timer = window.setInterval(load, 30000);
    return () => { active = false; window.clearInterval(timer); };
  }, [role]);
  useEffect(() => {
    if (role !== "RIDER") return;
    let active = true;
    const refresh = () => fetch("/api/rider/workspace", { cache: "no-store" })
      .then(async response => { const result = await response.json(); if (!response.ok) throw new Error(result.error || "Unable to load rider jobs."); return result; })
      .then(result => { if (active) { setRiderData(result); setRiderError(""); } })
      .catch(error => { if (active) setRiderError(error instanceof Error ? error.message : "Unable to load rider jobs."); })
      .finally(() => { if (active) setRiderLoading(false); });
    setRiderLoading(true);
    void refresh();
    const timer = window.setInterval(() => { void refresh(); }, 20000);
    return () => { active = false; window.clearInterval(timer); };
  }, [role]);
  async function riderAction(action: string, orderId?: string, available?: boolean) {
    setRiderBusy(true); setRiderError(""); setNotice("");
    try {
      const response = await fetch("/api/rider/workspace", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, orderId, available }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update delivery.");
      setNotice(result.message || "Rider status updated.");
      const refreshed = await fetch("/api/rider/workspace", { cache: "no-store" });
      const data = await refreshed.json();
      if (!refreshed.ok) throw new Error(data.error || "Unable to refresh rider data.");
      setRiderData(data);
    } catch (error) { setRiderError(error instanceof Error ? error.message : "Could not update delivery."); }
    finally { setRiderBusy(false); }
  }
  const [activeTab, setActiveTab] = useState(role === "ADMIN" ? "Rider management" : details.links[0]);
  const [orderStates, setOrderStates] = useState(["New", "Preparing", "Ready for pickup"]);
  const [notice, setNotice] = useState("");
  const [restaurantMenu, setRestaurantMenu] = useState<Array<{ id: string; name: string; category: string; price: number; available: boolean }>>([
    { id: "rm-1", name: "Smoky party jollof", category: "Rice", price: 4500, available: true },
    { id: "rm-2", name: "Grilled chicken", category: "Grills", price: 6500, available: true },
    { id: "rm-3", name: "Plantain side", category: "Sides", price: 1500, available: false }
  ]);
  useEffect(() => {
    try {
      const saved = localStorage.getItem("cravely-restaurant-menu");
      if (saved) setRestaurantMenu(JSON.parse(saved));
    } catch { /* Keep the sample menu if browser storage is unavailable. */ }
  }, []);
  const [newMeal, setNewMeal] = useState({ name: "", category: "Rice", price: "" });
  const [restaurantOpen, setRestaurantOpen] = useState(true);
  const [menuError, setMenuError] = useState("");
  const totalItems = cartLines.reduce((sum, line) => sum + line.quantity, 0);
  const total = cartLines.reduce((sum, line) => sum + line.price * line.quantity, 0);

  function addMealToCart(restaurant: LiveRestaurant, meal: LiveRestaurant["menu"][number]) {
    const current = readCart();
    if (current.length && current.some(line => line.restaurantSlug !== restaurant.slug)) {
      setNotice("Cravely currently checks out one restaurant at a time. Complete or clear your current cart before ordering from another restaurant.");
      return;
    }
    addCartItem({ itemId: meal.id, restaurantSlug: restaurant.slug, restaurantName: restaurant.name, name: meal.name, price: meal.price, image: meal.image || restaurant.image || "", deliveryFee: restaurant.fee });
    setNotice(meal.name + " added to your cart.");
  }

  async function submitRiderReview(orderId: string) {
    setReviewBusy(orderId); setNotice(""); setCustomerWorkspaceError("");
    try {
      const response = await fetch("/api/customer/rider-review", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId, rating: reviewRatings[orderId] || 5 }) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error || "Could not submit your review.");
      const refreshed = await fetch("/api/customer/workspace", { cache: "no-store" }); const data = await refreshed.json(); if (!refreshed.ok) throw new Error(data.error || "Review saved, but order details could not refresh.");
      setCustomerWorkspace(data); setNotice("Thanks for rating your rider. Their rating has been updated.");
    } catch (error) { setCustomerWorkspaceError(error instanceof Error ? error.message : "Could not submit your review."); }
    finally { setReviewBusy(null); }
  }

  async function saveCustomerProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setProfileSaving(true); setProfileError(""); setNotice("");
    try {
      const response = await fetch("/api/customer/profile", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(profileForm) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update your profile.");
      setCustomerWorkspace(current => current ? { ...current, profile: { ...current.profile, ...result.profile } } : current);
      setNotice("Your profile has been updated.");
    } catch (error) { setProfileError(error instanceof Error ? error.message : "Could not update your profile."); }
    finally { setProfileSaving(false); }
  }

  async function saveAddress(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setAddressSaving(true); setAddressError(""); setNotice("");
    try {
      const response = await fetch("/api/customer/addresses", { method: editingAddressId ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...addressForm, id: editingAddressId }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save this address.");
      setCustomerWorkspace(current => current ? { ...current, addresses: editingAddressId ? current.addresses.map(item => item.id === editingAddressId ? result.address : item) : [result.address, ...current.addresses] } : current);
      setAddressForm(emptyAddress); setEditingAddressId(null); setNotice(editingAddressId ? "Delivery address updated." : "Delivery address saved.");
    } catch (error) { setAddressError(error instanceof Error ? error.message : "Could not save this address."); }
    finally { setAddressSaving(false); }
  }

  async function deleteAddress(id: string) {
    if (!window.confirm("Delete this saved delivery address?")) return;
    setAddressError(""); setNotice("");
    try {
      const response = await fetch("/api/customer/addresses", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not delete this address.");
      setCustomerWorkspace(current => current ? { ...current, addresses: current.addresses.filter(item => item.id !== id) } : current);
      if (editingAddressId === id) { setEditingAddressId(null); setAddressForm(emptyAddress); }
      setNotice("Delivery address deleted.");
    } catch (error) { setAddressError(error instanceof Error ? error.message : "Could not delete this address."); }
  }

  async function createRider(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setRiderAdminBusy(true); setRiderAdminError(""); setNotice("");
    try {
      const response = await fetch("/api/admin/riders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(newRider) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error || "Unable to register rider.");
      setNewRider({ fullName: "", email: "", username: "", phone: "", vehicleType: "Motorcycle", password: "" });
      const refreshed = await fetch("/api/admin/riders", { cache: "no-store" }); const data = await refreshed.json();
      if (!refreshed.ok) throw new Error(data.error || "Rider created but list refresh failed.");
      setManagedRiders(data.riders || []); setNotice("Rider account created successfully. The rider can now sign in.");
    } catch (error) { setRiderAdminError(error instanceof Error ? error.message : "Unable to register rider."); }
    finally { setRiderAdminBusy(false); }
  }
  async function moderateRider(id: string, change: { suspended: boolean }) {
    setRiderAdminBusy(true); setRiderAdminError(""); setNotice("");
    try {
      const response = await fetch("/api/admin/riders", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, ...change }) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error || "Unable to update rider.");
      setManagedRiders(current => current.map(r => r.id === id ? { ...r, suspended: result.rider.suspended, available: result.rider.available } : r));
      setNotice("Rider account updated.");
    } catch (error) { setRiderAdminError(error instanceof Error ? error.message : "Unable to update rider."); }
    finally { setRiderAdminBusy(false); }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }

  function updateOrder(index: number, next: string) {
    setOrderStates(current => current.map((state, i) => i === index ? next : state));
    setNotice("Order status updated in this demo session.");
  }

  return <div className="portal-shell">
    <aside className="portal-sidebar">
      <Link href="/" className="brand brand-logo-link" aria-label="Cravely home"><span className="portal-wordmark">Cravely</span></Link>
      <div className="portal-label">{role === "ADMIN" ? "ADMINISTRATION" : role + " PORTAL"}</div>
      <button className="mobile-portal-menu-toggle" type="button" aria-label={mobileNavOpen ? "Close navigation menu" : "Open navigation menu"} aria-expanded={mobileNavOpen} aria-controls="portal-mobile-navigation-panel" onClick={() => setMobileNavOpen(open => !open)}><span aria-hidden="true">{mobileNavOpen ? "×" : "☰"}</span><span>Menu</span></button>
      <div id="portal-mobile-navigation-panel" className={`portal-menu-panel${mobileNavOpen ? " mobile-open" : ""}`}><nav id="portal-mobile-navigation" aria-label="Workspace navigation" className={`portal-nav${mobileNavOpen ? " mobile-open" : ""}`}>{details.links.map(link => <button key={link} className={activeTab === link ? "selected" : ""} onClick={() => { setActiveTab(link); setMobileNavOpen(false); }}>{link}</button>)}</nav><div className="sidebar-bottom"><div className="user-chip"><span className="avatar">{username.slice(0,1).toUpperCase()}</span><div><strong>{username}</strong><small>{role.toLowerCase()}</small></div></div><button className="logout-button" onClick={logout}>↗ &nbsp;Sign out</button></div></div>
    </aside>
    <nav className="portal-bottom-nav" aria-label="Main navigation">{details.links.map((link, index) => <button key={link} className={activeTab === link ? "selected" : ""} aria-current={activeTab === link ? "page" : undefined} onClick={() => { setActiveTab(link); setMobileNavOpen(false); }}><span className="bottom-nav-icon" aria-hidden="true">{["⌂","⌕","▤","♙","▣","₦","▥","⚙"][index % 8]}</span><span>{link}</span></button>)}</nav>
    <main className="portal-main">
      <header className="portal-topbar"><div><span className="portal-city">⌖ &nbsp;Ibadan, Nigeria</span><span className="demo-badge">{role === "CUSTOMER" ? "LIVE RESTAURANTS" : "DEMO MODE"}</span></div><div className="portal-top-right">Good day, {username}</div></header>
      <div className="portal-content">
        <div className="portal-heading"><div><div className="section-kicker">{role === "ADMIN" ? "CRAVELY CONTROL CENTRE" : "YOUR CRAVELY SPACE"}</div><h1>{activeTab === details.links[0] ? details.title : activeTab}</h1><p>{details.subtitle}</p></div>{role === "CUSTOMER" && <div className="cart-total">🛍 {totalItems} items · ₦{total.toLocaleString("en-NG")}</div>}</div>
        {notice && <div className="success-note">{notice}</div>}

        {role === "CUSTOMER" && activeTab === "Discover food" && <>
          <div className="portal-banner"><div><span>MADE FOR YOUR CRAVINGS</span><h2>Something delicious<br/>is just around the corner.</h2><p>Discover meals from local kitchens around Ibadan.</p></div><div className="banner-symbol">✳</div></div>
          <div className="portal-section-title"><h2>Restaurants around you</h2><span>Approved Cravely partners · Ibadan</span></div>
          {restaurantsLoading && <div className="portal-placeholder compact"><h2>Finding restaurants…</h2><p>Loading approved restaurants and available menus.</p></div>}
          {restaurantsError && <div className="form-error" role="alert">{restaurantsError}</div>}
          {!restaurantsLoading && !restaurantsError && liveRestaurants.length === 0 && <div className="portal-placeholder compact"><h2>No restaurants are live yet</h2><p>New restaurant partners will appear here after the Cravely team approves their applications and they add available menu items.</p></div>}
          <div className="meal-grid">{liveRestaurants.map(restaurant=><article className="meal-card" key={restaurant.id}>
            <img src={restaurant.image || "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=900&q=80"} alt={restaurant.name}/>
            <div className="meal-card-body"><small>{restaurant.address}</small><h3>{restaurant.name}</h3><p>{restaurant.description || "Explore meals from this Cravely restaurant."}</p>
              {restaurant.menu.length === 0 ? <small>No available meals yet.</small> : restaurant.menu.map(meal=><div key={meal.id} style={{borderTop:"1px solid var(--line, #eee)",paddingTop:10,marginTop:10}}>
                <div style={{display:"flex",gap:10,alignItems:"center"}}>{meal.image && <img src={meal.image} alt="" style={{width:54,height:54,objectFit:"cover",borderRadius:9}}/>}<div style={{flex:1,minWidth:0}}><strong>{meal.name}</strong><small style={{display:"block"}}>{meal.category}</small></div></div>
                <div className="meal-card-bottom"><strong>₦{meal.price.toLocaleString("en-NG")}</strong><button onClick={()=>addMealToCart(restaurant,meal)}>+ Add</button></div>
                {cartLines.find(line => line.itemId === meal.id) ? <small className="quantity-note">{cartLines.find(line => line.itemId === meal.id)?.quantity} in your basket</small> : null}
              </div>)}
            </div></article>)}</div>
          <div className="checkout-strip"><div><strong>Your basket</strong><span>{totalItems} items · ₦{total.toLocaleString("en-NG")}</span></div><Link className="btn" aria-disabled={!totalItems} href={totalItems ? "/cart" : "#"} onClick={event => { if (!totalItems) event.preventDefault(); }}>Continue to checkout →</Link></div>
        </>}

        {role === "CUSTOMER" && activeTab !== "Discover food" && <>
          {customerWorkspaceLoading && <div className="portal-placeholder"><h2>Loading your {activeTab.toLowerCase()}…</h2><p>Retrieving your saved information from Cravely.</p></div>}
          {customerWorkspaceError && <div className="form-error" role="alert">{customerWorkspaceError}</div>}
          {customerWorkspace && activeTab === "My orders" && <><div className="portal-section-title"><h2>Your order tracking</h2><span>Updates automatically</span></div>{customerWorkspace.orders.length ? <div className="customer-tracking-list">{customerWorkspace.orders.map(order => { const stage = orderStageIndex(order.status); const cancelled = order.status === "CANCELLED"; return <article className="customer-tracking-card" key={order.id}><div className="tracking-card-head"><div><span className="section-kicker">ORDER {order.number}</span><h3>{order.restaurant}</h3><small>{new Date(order.createdAt).toLocaleString("en-NG")}</small></div><span className={"order-status "+(cancelled ? "tracking-cancelled" : "")}>{order.status.replaceAll("_"," ")}</span></div><div className="tracking-order-summary"><span>{order.items.map(item => item.quantity + " × " + item.name).join(", ")}</span><strong>₦{order.totalNaira.toLocaleString("en-NG")}</strong></div><div className={"tracking-progress "+(cancelled ? "is-cancelled" : "")}>{orderTrackingStages.map((item,index)=><div className={"tracking-step "+(!cancelled && index <= stage ? "completed" : "")+(index === stage ? " current" : "")} key={item.key}><span className="tracking-step-dot">{!cancelled && index < stage ? "✓" : index+1}</span><div><strong>{item.title}</strong><small>{item.description}</small></div></div>)}</div>{order.status === "PENDING" && <p className="tracking-note">Your order has been placed and is waiting for restaurant confirmation.</p>}{cancelled && <p className="tracking-note tracking-cancel-note">This order was cancelled. Contact Cravely support if you need assistance.</p>}<div className="tracking-card-footer"><span>Payment: {order.payment.replaceAll("_"," ")}</span>{order.rider ? <span>Rider: {order.rider.name}{order.rider.phone ? " · "+order.rider.phone : ""} · {order.rider.reviewCount ? "★ "+order.rider.rating+" ("+order.rider.reviewCount+" reviews)" : "New rider"}</span> : <span>Rider details appear after assignment.</span>}</div>
              {order.status === "DELIVERED" && order.rider && (order.riderReview ? <div className="tracking-note">Your rating: {"★".repeat(order.riderReview.rating)}{"☆".repeat(5-order.riderReview.rating)} · Thank you for reviewing {order.rider.name}.</div> : <div className="tracking-note"><strong>How was your delivery with {order.rider.name}?</strong><div style={{display:"flex",gap:8,alignItems:"center",marginTop:10}}>{[1,2,3,4,5].map(star=><button type="button" key={star} aria-label={star+" star rating"} onClick={()=>setReviewRatings(current=>({...current,[order.id]:star}))} style={{border:0,background:"transparent",fontSize:26,cursor:"pointer",color:star <= (reviewRatings[order.id] || 5) ? "#e5a000" : "#c8c8c8"}}>★</button>)}<button type="button" className="btn" disabled={reviewBusy===order.id} onClick={()=>void submitRiderReview(order.id)}>{reviewBusy===order.id ? "Submitting…" : "Submit rating"}</button></div></div>)}</article>})}</div> : <div className="portal-placeholder"><h2>No orders yet</h2><p>Orders you place with Cravely restaurants will appear here with live progress updates.</p><button className="btn" onClick={() => setActiveTab("Discover food")}>Discover restaurants</button></div>}</>}
          {customerWorkspace && activeTab === "Saved addresses" && <><div className="portal-section-title"><h2>Your delivery addresses</h2><span>{customerWorkspace.addresses.length} saved</span></div><div className="customer-address-layout"><form className="customer-address-form" onSubmit={saveAddress}><div className="address-form-heading"><h3>{editingAddressId ? "Edit address" : "Add a delivery address"}</h3><p>Save places you regularly order from.</p></div><label>Address label<input required value={addressForm.label} onChange={e=>setAddressForm(v=>({...v,label:e.target.value}))} placeholder="Home, Work, Hostel"/></label><div className="address-form-two"><label>Recipient name<input required value={addressForm.recipient} onChange={e=>setAddressForm(v=>({...v,recipient:e.target.value}))}/></label><label>Phone number<input required type="tel" value={addressForm.phone} onChange={e=>setAddressForm(v=>({...v,phone:e.target.value}))} placeholder="08012345678"/></label></div><label>Street address / building<input required value={addressForm.addressLine} onChange={e=>setAddressForm(v=>({...v,addressLine:e.target.value}))} placeholder="House number, street, landmark"/></label><div className="address-form-two"><label>Area / neighbourhood<input required value={addressForm.area} onChange={e=>setAddressForm(v=>({...v,area:e.target.value}))} placeholder="e.g. Bodija"/></label><label>City<input required value={addressForm.cityName} onChange={e=>setAddressForm(v=>({...v,cityName:e.target.value}))}/></label></div><label>State<input required value={addressForm.state} onChange={e=>setAddressForm(v=>({...v,state:e.target.value}))}/></label>{addressError && <div className="form-error" role="alert">{addressError}</div>}<div className="address-form-actions"><button className="btn" type="submit" disabled={addressSaving}>{addressSaving ? "Saving…" : editingAddressId ? "Update address" : "Save address"}</button>{editingAddressId && <button type="button" className="btn btn-outline" onClick={()=>{setEditingAddressId(null);setAddressForm(emptyAddress);setAddressError("");}}>Cancel</button>}</div></form><section className="customer-saved-addresses"><h3>Saved places</h3>{customerWorkspace.addresses.length ? customerWorkspace.addresses.map(address=><article className="customer-address-card" key={address.id}><div className="customer-address-card-top"><span className="address-label-pill">{address.label || "Delivery address"}</span><div><button type="button" onClick={()=>{setEditingAddressId(address.id);setAddressForm({label:address.label || "",recipient:address.recipient,phone:address.phone,addressLine:address.addressLine,area:address.area,cityName:address.cityName,state:address.state});setAddressError("");}}>Edit</button><button type="button" className="address-delete" onClick={()=>void deleteAddress(address.id)}>Delete</button></div></div><strong>{address.recipient}</strong><p>{address.addressLine}, {address.area}, {address.cityName}, {address.state}</p><small>{address.phone}</small></article>) : <div className="address-empty-state"><span>⌖</span><strong>No saved places yet</strong><p>Add your home, office or hostel address for easier checkout.</p></div>}</section></div></>}
          {customerWorkspace && activeTab === "Account" && <div className="customer-account-layout"><section className="customer-profile-card"><div className="customer-profile-heading"><div className="customer-profile-avatar">{(customerWorkspace.profile.fullName || username).slice(0,1).toUpperCase()}</div><div><span className="section-kicker">CUSTOMER PROFILE</span><h2>{customerWorkspace.profile.fullName}</h2><p>Member since {new Date(customerWorkspace.profile.createdAt).toLocaleDateString("en-NG",{month:"long",year:"numeric"})}</p></div></div><form className="customer-profile-form" onSubmit={saveCustomerProfile}><label>Full name<input required minLength={2} value={profileForm.fullName} onChange={e=>setProfileForm(v=>({...v,fullName:e.target.value}))}/></label><label>Username<input required minLength={3} maxLength={20} pattern="[a-zA-Z0-9_]+" value={profileForm.username} onChange={e=>setProfileForm(v=>({...v,username:e.target.value}))}/><small>3–20 letters, numbers or underscores.</small></label><label>Email address<input value={customerWorkspace.profile.email} readOnly/><small>Email changes will be added in a later account-security step.</small></label><label>Phone number<input type="tel" value={profileForm.phone} onChange={e=>setProfileForm(v=>({...v,phone:e.target.value}))} placeholder="e.g. 08012345678"/></label>{profileError && <div className="form-error" role="alert">{profileError}</div>}<button className="btn" type="submit" disabled={profileSaving}>{profileSaving ? "Saving changes…" : "Save profile changes"}</button></form></section><aside className="customer-account-side"><div className="portal-placeholder compact"><div className="placeholder-icon">✉</div><h3>Account email</h3><p>{customerWorkspace.profile.email}</p></div><div className="portal-placeholder compact"><div className="placeholder-icon">♙</div><h3>Account details</h3><p>Your Cravely customer account was created on {new Date(customerWorkspace.profile.createdAt).toLocaleDateString("en-NG")}.</p></div></aside></div>}
        </>}
        {role === "ADMIN" && <>
          <div className="stats-grid">{[["Total orders","0","↗"],["Registered customers","1 demo","♙"],["Partner restaurants","0","⌂"],["Platform revenue","₦0","₦"]].map(([label,value,icon])=><div className="stat-card" key={label}><span>{label}</span><strong>{value}</strong><small>{icon} Live figures activate with database connection</small></div>)}</div>
          <div className="portal-section-title"><h2>Portal previews</h2><span>Switch between the demo workspaces</span></div>
          <div className="portal-shortcuts"><Link href="/customer">Customer portal ↗</Link><Link href="/restaurant">Restaurant portal ↗</Link><Link href="/rider">Rider portal ↗</Link></div>
          <div className="portal-section-title"><h2>Platform management</h2><span>Administration modules</span></div>
          <div className="module-grid">{["Customer accounts","Restaurant approvals","Rider management","Order management","Payment records","Delivery zones","Commission settings","Platform reports"].map((item,i)=><button className="module-card" key={item} onClick={()=>setActiveTab(item)}><span>{["♙","⌂","🚴","▤","₦","⌖","％","▥"][i]}</span><strong>{item}</strong><small>Open management module →</small></button>)}</div>
          {true ? <>
            <div className="portal-section-title"><h2>Rider management</h2><span>{managedRiders.length} registered riders</span></div>
            <div className="stats-grid"><div className="stat-card"><span>Total riders</span><strong>{managedRiders.length}</strong><small>Registered delivery accounts</small></div><div className="stat-card"><span>Online</span><strong>{managedRiders.filter(r=>r.available&&!r.suspended).length}</strong><small>Currently accepting deliveries</small></div><div className="stat-card"><span>Active accounts</span><strong>{managedRiders.filter(r=>!r.suspended).length}</strong><small>Can access rider workspace</small></div><div className="stat-card"><span>Suspended</span><strong>{managedRiders.filter(r=>r.suspended).length}</strong><small>Access restricted</small></div></div>
            <form className="restaurant-menu-form rider-create-form" onSubmit={createRider}>
              <div className="address-form-heading"><h3>Register a delivery rider</h3><p>Rider accounts are activated immediately when you create them.</p></div>
              <label>Full name<input required minLength={3} value={newRider.fullName} onChange={e=>setNewRider(v=>({...v,fullName:e.target.value}))} placeholder="Rider's full name"/></label>
              <label>Email address<input required type="email" value={newRider.email} onChange={e=>setNewRider(v=>({...v,email:e.target.value}))} placeholder="rider@example.com"/></label>
              <label>Username<input required minLength={3} maxLength={24} pattern="[a-zA-Z0-9_]+" value={newRider.username} onChange={e=>setNewRider(v=>({...v,username:e.target.value.toLowerCase()}))} placeholder="rider_username"/></label>
              <label>Phone number<input required type="tel" value={newRider.phone} onChange={e=>setNewRider(v=>({...v,phone:e.target.value}))} placeholder="08012345678"/></label>
              <label>Vehicle type<select value={newRider.vehicleType} onChange={e=>setNewRider(v=>({...v,vehicleType:e.target.value}))}><option>Motorcycle</option><option>Bicycle</option><option>Car</option><option>Van</option></select></label>
              <label>Temporary password<input required minLength={12} type="password" value={newRider.password} onChange={e=>setNewRider(v=>({...v,password:e.target.value}))} placeholder="At least 12 characters"/></label>
              {riderAdminError && <div className="form-error" role="alert">{riderAdminError}</div>}
              <button className="btn" type="submit" disabled={riderAdminBusy}>{riderAdminBusy ? "Please wait…" : "Create rider account"}</button>
            </form>
            {riderAdminLoading ? <div className="portal-placeholder compact"><h2>Loading rider records…</h2></div> : managedRiders.length ? <div className="rider-management-list">{managedRiders.map(r=><article className="rider-management-card" key={r.id}><div className="rider-management-main"><div className="rider-avatar">{r.name.slice(0,1).toUpperCase()}</div><div><strong>{r.name}</strong><span>{r.email} · {r.phone || "No phone number"}</span><small>{r.vehicleType || "Vehicle not specified"} · {r.deliveries} deliveries · Joined {new Date(r.createdAt).toLocaleDateString("en-NG")}</small></div></div><div className="rider-status-pills"><span className={r.suspended?"rider-pill suspended":"rider-pill approved"}>{r.suspended?"Suspended":"Active"}</span><span className="rider-pill neutral">{r.available?"Online":"Offline"}</span></div><div className="rider-management-actions">{!r.suspended && <button className="btn btn-outline" disabled={riderAdminBusy} onClick={()=>void moderateRider(r.id,{suspended:true})}>Suspend</button>}{r.suspended && <button className="btn" disabled={riderAdminBusy} onClick={()=>void moderateRider(r.id,{suspended:false})}>Restore account</button>}</div></article>)}</div> : <div className="portal-placeholder compact"><h2>No riders registered</h2><p>Create the first rider account using the form above.</p></div>}
          </> : <div className="portal-placeholder compact"><h2>{activeTab === "Overview" ? "System activity" : activeTab}</h2><p>{activeTab === "Overview" ? "No live transactions yet. Connect your database to begin managing real customers, restaurants, riders and orders." : "This management workspace is ready for its database-backed implementation."}</p></div>}
        </>}

        {role === "RESTAURANT" && <>
          {activeTab === "Overview" && <>
            <div className="delivery-card restaurant-live-card"><div><span className="section-kicker">RESTAURANT STATUS</span><h3>{restaurantOpen ? "You are accepting orders" : "Your restaurant is paused"}</h3><p>{restaurantOpen ? "Customers can see your menu and place demo orders." : "Your restaurant is marked unavailable in this browser demo."}</p></div><button className={restaurantOpen ? "btn btn-outline" : "btn"} onClick={() => { setRestaurantOpen(v => !v); setNotice("Restaurant availability updated for this demo."); }}>{restaurantOpen ? "Pause orders" : "Start accepting orders"}</button></div>
            <div className="stats-grid">{[["Today's orders","3"],["Preparing",String(orderStates.filter(s=>s==="Preparing").length)],["Completed",String(orderStates.filter(s=>s==="Completed").length)],["Today's sales","₦14,800"]].map(([a,b])=><div className="stat-card" key={a}><span>{a}</span><strong>{b}</strong><small>Illustrative demo figures</small></div>)}</div>
            <div className="portal-section-title"><h2>Recent orders</h2><button className="text-action" onClick={()=>setActiveTab("Orders")}>View all orders →</button></div>
            <div className="order-list">{orderStates.slice(0,2).map((state,i)=><div className="order-row" key={i}><div><strong>CRV-100{i+1}</strong><span>{["Jollof rice · 2 items","Chicken wrap · 1 item"][i]}</span></div><span className="order-status">{state}</span><button className="small-link" onClick={()=>setActiveTab("Orders")}>Manage</button></div>)}</div>
          </>}
          {activeTab === "Orders" && <>
            <div className="portal-section-title"><h2>Incoming orders</h2><span>3 sample orders · demo data</span></div>
            <div className="order-list">{orderStates.map((state,i)=><div className="order-row" key={i}><div><strong>CRV-100{i+1}</strong><span>{["Jollof rice · 2 items · ₦8,500","Chicken wrap · 1 item · ₦4,200","Amala combo · 3 items · ₦6,100"][i]}</span></div><span className="order-status">{state}</span><select aria-label={"Update order CRV-100"+(i+1)} value={state} onChange={e=>updateOrder(i,e.target.value)}><option>New</option><option>Accepted</option><option>Preparing</option><option>Ready for pickup</option><option>Completed</option><option>Cancelled</option></select></div>)}</div>
            <p className="portal-hint">Accept new orders, move them through preparation and mark them ready for rider pickup.</p>
          </>}
          {activeTab === "Menu" && <>
            <div className="portal-section-title"><h2>Your menu</h2><span>{restaurantMenu.length} menu items</span></div>
            <form className="restaurant-menu-form" onSubmit={e=>{e.preventDefault();setMenuError("");const price=Number(newMeal.price);if(!newMeal.name.trim()||!Number.isFinite(price)||price<=0){setMenuError("Enter a meal name and a valid price.");return;}const updated=[...restaurantMenu,{id:"rm-"+Date.now(),name:newMeal.name.trim(),category:newMeal.category,price,available:true}];setRestaurantMenu(updated);localStorage.setItem("cravely-restaurant-menu",JSON.stringify(updated));setNewMeal({name:"",category:"Rice",price:""});setNotice("Menu item added.");}}>
              <label>Meal name<input value={newMeal.name} onChange={e=>setNewMeal(v=>({...v,name:e.target.value}))} placeholder="e.g. Ofada rice combo"/></label>
              <label>Category<select value={newMeal.category} onChange={e=>setNewMeal(v=>({...v,category:e.target.value}))}><option>Rice</option><option>Local dishes</option><option>Swallow</option><option>Grills</option><option>Drinks</option><option>Sides</option></select></label>
              <label>Price (₦)<input type="number" min="1" value={newMeal.price} onChange={e=>setNewMeal(v=>({...v,price:e.target.value}))} placeholder="4500"/></label>
              <button className="btn" type="submit">+ Add menu item</button>
              {menuError && <span className="form-error">{menuError}</span>}
            </form>
            <div className="restaurant-menu-list">{restaurantMenu.map((meal)=><div className="restaurant-menu-row" key={meal.id}><div><strong>{meal.name}</strong><span>{meal.category} · ₦{Number(meal.price).toLocaleString("en-NG")}</span></div><span className={meal.available?"availability-on":"availability-off"}>{meal.available?"Available":"Unavailable"}</span><button className="small-link" onClick={()=>{const updated=restaurantMenu.map((m)=>m.id===meal.id?{...m,available:!m.available}:m);setRestaurantMenu(updated);localStorage.setItem("cravely-restaurant-menu",JSON.stringify(updated));}}>Toggle</button><button className="small-link danger-link" onClick={()=>{const updated=restaurantMenu.filter((m)=>m.id!==meal.id);setRestaurantMenu(updated);localStorage.setItem("cravely-restaurant-menu",JSON.stringify(updated));}}>Remove</button></div>)}</div>
          </>}
          {activeTab === "Availability" && <div className="portal-placeholder"><div className="placeholder-icon">◷</div><h2>Restaurant availability</h2><p>Control whether customers can place orders from your restaurant.</p><button className={restaurantOpen?"btn btn-outline":"btn"} onClick={()=>{setRestaurantOpen(v=>!v);setNotice("Restaurant availability updated for this demo.");}}>{restaurantOpen?"Pause incoming orders":"Resume incoming orders"}</button></div>}
          {activeTab === "Sales" && <>
            <div className="stats-grid">{[["Gross sales","₦19,300"],["Delivery fees","₦1,800"],["Completed orders","0"],["Average order","₦6,433"]].map(([a,b])=><div className="stat-card" key={a}><span>{a}</span><strong>{b}</strong><small>Illustrative demo figures</small></div>)}</div>
            <div className="portal-placeholder compact"><h2>Sales summary</h2><p>Your real sales, payouts, commissions and downloadable reports will appear here after payment and database integration.</p></div>
          </>}
        </>}

        {role === "RIDER" && <>
          {riderError && <div className="form-error" role="alert">{riderError}</div>}
          {riderLoading && !riderData && <div className="portal-placeholder"><h2>Loading rider workspace…</h2><p>Checking available deliveries.</p></div>}
          {riderData && <>
            <div className="stats-grid">
              <div className="stat-card"><span>Available jobs</span><strong>{riderData.availableJobs.length}</strong><small>Paid orders ready for pickup</small></div>
              <div className="stat-card"><span>My active deliveries</span><strong>{riderData.deliveries.filter((job)=>job.status !== "DELIVERED").length}</strong><small>Assigned to your account</small></div>
              <div className="stat-card"><span>Completed deliveries</span><strong>{riderData.deliveries.filter((job)=>job.status === "DELIVERED").length}</strong><small>All-time completed</small></div>
              <div className="stat-card"><span>Rider status</span><strong>{riderData.rider.available ? "Online" : "Busy / Offline"}</strong><small>Saved to Cravely</small></div><div className="stat-card"><span>Customer rating</span><strong>★ {riderData.rider.rating.toFixed(1)}</strong><small>{riderData.rider.reviewCount} customer reviews</small></div>
            </div>
            <div className="delivery-card"><div><span className="section-kicker">RIDER AVAILABILITY</span><h3>{riderData.rider.available ? "You are available for deliveries" : "You are currently unavailable"}</h3><p>When online, you can accept delivery jobs ready for pickup.</p></div><button className="btn btn-outline" disabled={riderBusy} onClick={()=>void riderAction("availability",undefined,!riderData.rider.available)}>{riderData.rider.available ? "Go offline" : "Go online"}</button></div>
            {activeTab === "Available jobs" && <>
              <div className="portal-section-title"><h2>Available delivery jobs</h2><span>{riderData.availableJobs.length} available</span></div>
              {riderData.availableJobs.length ? <div className="order-list">{riderData.availableJobs.map((job)=><article className="delivery-card" key={job.id}><div><span className="section-kicker">DELIVERY · {job.number}</span><h3>{job.restaurant}</h3><p><strong>Pickup:</strong> {job.pickupAddress}</p><p><strong>Drop-off:</strong> {job.dropAddress}</p><p><strong>Customer:</strong> {job.recipient} · {job.phone}</p><p>{job.items.map((item)=>item.quantity+" × "+item.name).join(", ")}</p><strong>Order value: ₦{job.totalNaira.toLocaleString("en-NG")}</strong></div><button className="btn" disabled={riderBusy || !riderData.rider.available} onClick={()=>void riderAction("accept",job.id)}>{riderBusy ? "Please wait…" : "Accept delivery"}</button></article>)}</div> : <div className="portal-placeholder"><h2>No delivery jobs available</h2><p>Paid orders marked ready for pickup by restaurants will appear here.</p></div>}
            </>}
            {activeTab === "My deliveries" && <>
              <div className="portal-section-title"><h2>My deliveries</h2><span>{riderData.deliveries.length} assigned</span></div>
              {riderData.deliveries.length ? <div className="order-list">{riderData.deliveries.map((job)=><article className="delivery-card" key={job.id}><div><span className="section-kicker">DELIVERY · {job.number}</span><h3>{job.restaurant}</h3><p>Pickup: {job.pickupAddress}</p><p>Drop-off: {job.dropAddress}</p><p>Customer: {job.recipient} · {job.phone}</p><span className="order-status">{job.status.replaceAll("_"," ")}</span></div>{job.status === "READY_FOR_PICKUP" ? <button className="btn" disabled={riderBusy} onClick={()=>void riderAction("picked_up",job.id)}>Confirm pickup</button> : job.status === "PICKED_UP" ? <button className="btn" disabled={riderBusy} onClick={()=>void riderAction("delivered",job.id)}>Mark delivered</button> : <strong>{job.status === "DELIVERED" ? "Completed" : job.status === "CANCELLED" ? "Cancelled" : "Waiting for restaurant to prepare this order"}</strong>}</article>)}</div> : <div className="portal-placeholder"><h2>No assigned deliveries</h2><p>Accept an available delivery job to see it here.</p></div>}
            </>}
            {activeTab === "Earnings" && <div className="portal-placeholder"><h2>Delivery earnings</h2><p>Cravely will show verified delivery payouts here when rider compensation and settlement rates are configured.</p><strong>Completed deliveries: {riderData.deliveries.filter((job)=>job.status === "DELIVERED").length}</strong></div>}
            {activeTab === "Profile" && <div className="portal-placeholder"><h2>Rider profile</h2><p>Rider account: {username}</p><p>Vehicle: {riderData.rider.vehicleType || "Not specified"}</p><p>Availability: {riderData.rider.available ? "Online" : "Offline"}</p></div>}
          </>}
        </>}
      </div>
    </main>
  </div>;
}