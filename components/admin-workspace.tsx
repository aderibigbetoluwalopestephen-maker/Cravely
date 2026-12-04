"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Tab = "Overview" | "Restaurants" | "Customers" | "Riders" | "Orders" | "Payments";
type Data = {
  stats: { users: number; customers: number; restaurants: number; pendingRestaurants: number; riders: number; orders: number; payments: number; revenueNaira: number };
  restaurants: { id: string; name: string; address: string; image: string | null; status: string; isOpen: boolean; owner: string; email: string; phone: string | null; orders: number; menuItems: number; createdAt: string }[];
  customers: { id: string; fullName: string; email: string; phone: string | null; createdAt: string; orders: number }[];
  riders: { id: string; userId: string; name: string; email: string; phone: string | null; available: boolean; deliveries: number; createdAt: string }[];
  orders: { id: string; number: string; status: string; totalNaira: number; createdAt: string; customer: string; customerEmail: string; restaurant: string; payment: string; rider: string | null }[];
  payments: { id: string; reference: string; provider: string; amountNaira: number; status: string; orderNumber: string; customer: string; createdAt: string }[];
};

const money = (amount: number) => "₦" + amount.toLocaleString("en-NG", { maximumFractionDigits: 2 });
const date = (value: string) => new Date(value).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });

export default function AdminWorkspace({ username }: { username: string }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [tab, setTab] = useState<Tab>("Overview");
  const [data, setData] = useState<Data | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [riderForm, setRiderForm] = useState({ fullName: "", email: "", username: "", phone: "", vehicleType: "", password: "" });
  const [creatingRider, setCreatingRider] = useState(false);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/workspace", { cache: "no-store" });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || `Admin request failed (${response.status}).`);
      if (!result || !result.stats || !Array.isArray(result.restaurants)) throw new Error("The admin API returned incomplete data. Refresh the page or contact support.");
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load admin records.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  async function setRestaurantStatus(id: string, status: string) {
    setSaving(id);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/workspace", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ restaurantId: id, status })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update restaurant.");
      setNotice("Restaurant status updated.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update restaurant.");
    } finally {
      setSaving("");
    }
  }

  async function createRider(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setCreatingRider(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/admin/riders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(riderForm) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to create rider.");
      setNotice("Rider account created. Share the login details securely with the rider.");
      setRiderForm({ fullName: "", email: "", username: "", phone: "", vehicleType: "", password: "" });
      await load();
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to create rider."); }
    finally { setCreatingRider(false); }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }

  const nav: Tab[] = ["Overview", "Restaurants", "Customers", "Riders", "Orders", "Payments"];

  return <div className="portal-shell">
    <aside className="portal-sidebar">
      <Link href="/" className="brand brand-logo-link" aria-label="Cravely home"><span className="portal-wordmark">Cravely</span></Link>
      <div className="portal-label">SUPER ADMINISTRATION</div>
      <button className="mobile-portal-menu-toggle" type="button" aria-label={mobileNavOpen ? "Close navigation menu" : "Open navigation menu"} aria-expanded={mobileNavOpen} aria-controls="admin-mobile-navigation-panel" onClick={() => setMobileNavOpen(open => !open)}><span aria-hidden="true">{mobileNavOpen ? "×" : "☰"}</span><span>Menu</span></button>
      <div id="admin-mobile-navigation-panel" className={`portal-menu-panel${mobileNavOpen ? " mobile-open" : ""}`}><nav id="admin-mobile-navigation" aria-label="Workspace navigation" className={`portal-nav${mobileNavOpen ? " mobile-open" : ""}`}>{nav.map(item => <button key={item} className={tab === item ? "selected" : ""} onClick={() => { setTab(item); setMobileNavOpen(false); }}>{item}</button>)}</nav><div className="sidebar-bottom">
        <div className="user-chip"><span className="avatar">{username.slice(0, 1).toUpperCase()}</span><div><strong>{username}</strong><small>Super Admin</small></div></div>
        <button className="logout-button" onClick={logout}>↗ &nbsp;Sign out</button>
      </div></div>
    </aside>
    <nav className="portal-bottom-nav" aria-label="Main navigation">{nav.map((item, index) => <button key={item} className={tab === item ? "selected" : ""} aria-current={tab === item ? "page" : undefined} onClick={() => { setTab(item); setMobileNavOpen(false); }}><span className="bottom-nav-icon" aria-hidden="true">{["⌂","▣","♙","♧","▤","₦"][index % 6]}</span><span>{item}</span></button>)}</nav>
    <main className="portal-main">
      <header className="portal-topbar"><div><span className="portal-city">⌖ &nbsp;Ibadan, Nigeria</span><span className="demo-badge" style={{ background: data ? "#e8f7ed" : error ? "#fff0ed" : "#fff7e6", color: data ? "#176b39" : error ? "#a12b1f" : "#805400" }}>{data ? "DATABASE CONNECTED" : error ? "DATABASE ISSUE" : "CHECKING DATABASE…"}</span></div><div className="portal-top-right">Cravely Control Centre</div></header>
      <div className="portal-content">
        <div className="portal-heading"><div><div className="section-kicker">PLATFORM OPERATIONS</div><h1>{tab === "Overview" ? "Admin overview" : tab}</h1><p>Monitor and manage Cravely platform records.</p></div><button className="btn btn-outline" onClick={() => void load()} disabled={loading}>↻ Refresh data</button></div>
        {notice && <div className="success-note">{notice}</div>}
        {error && <div className="form-error" role="alert">{error}</div>}
        {loading && !data && <div className="portal-placeholder"><h2>Loading platform records…</h2><p>Connecting securely to the Cravely database.</p></div>}
        {!loading && !data && <div className="portal-placeholder"><h2>Admin data unavailable</h2><p>{error || "Please refresh and try again."}</p><button className="btn" onClick={() => void load()}>Try again</button></div>}
        {data && <>
          {tab === "Overview" && <>
            <div className="stats-grid">
              <div className="stat-card"><span>All user accounts</span><strong>{data.stats.users}</strong><small>Registered platform accounts</small></div>
              <div className="stat-card"><span>Restaurants</span><strong>{data.stats.restaurants}</strong><small>{data.stats.pendingRestaurants} awaiting approval</small></div>
              <div className="stat-card"><span>Orders</span><strong>{data.stats.orders}</strong><small>All recorded orders</small></div>
              <div className="stat-card"><span>Successful payments</span><strong>{money(data.stats.revenueNaira)}</strong><small>Confirmed payment records</small></div>
            </div>
            <div className="stats-grid" style={{ marginTop: 14 }}>
              <div className="stat-card"><span>Customers</span><strong>{data.stats.customers}</strong><small>Customer accounts</small></div>
              <div className="stat-card"><span>Registered riders</span><strong>{data.stats.riders}</strong><small>Rider profiles</small></div>
              <div className="stat-card"><span>Payment records</span><strong>{data.stats.payments}</strong><small>All payment statuses</small></div>
              <div className="stat-card"><span>Pending restaurant reviews</span><strong>{data.stats.pendingRestaurants}</strong><small>Applications to review</small></div>
            </div>
            <div className="portal-section-title"><h2>Restaurant applications</h2><button className="text-action" onClick={() => setTab("Restaurants")}>Review restaurants →</button></div>
            {data.restaurants.filter(r => r.status === "PENDING").length ? <div className="order-list">{data.restaurants.filter(r => r.status === "PENDING").slice(0, 5).map(r => <div className="order-row" key={r.id}>{r.image && <img src={r.image} alt={r.name} style={{width:64,height:64,objectFit:"cover",borderRadius:10}}/>}<div><strong>{r.name}</strong><span>{r.owner} · {r.email}</span></div><span className="order-status">Pending</span><button className="btn" disabled={saving === r.id} onClick={() => void setRestaurantStatus(r.id, "ACTIVE")}>Approve</button></div>)}</div> : <div className="portal-placeholder compact"><h2>No pending applications</h2><p>New restaurant applications will appear here for review.</p></div>}
            <div className="portal-section-title"><h2>Latest orders</h2><button className="text-action" onClick={() => setTab("Orders")}>View all →</button></div>
            <div className="order-list">{data.orders.slice(0, 5).map(o => <div className="order-row" key={o.id}><div><strong>{o.number}</strong><span>{o.customer} · {o.restaurant}</span></div><span className="order-status">{o.status.replaceAll("_", " ")}</span><strong>{money(o.totalNaira)}</strong></div>)}</div>
          </>}
          {tab === "Restaurants" && <>
            <div className="portal-section-title"><h2>Restaurant management</h2><span>{data.restaurants.length} recent records</span></div>
            {data.restaurants.length ? <div className="order-list">{data.restaurants.map(r => <div className="order-row" key={r.id}>{r.image && <img src={r.image} alt={r.name} style={{width:64,height:64,objectFit:"cover",borderRadius:10}}/>}<div><strong>{r.name}</strong><span>{r.address} · Owner: {r.owner} · {r.email}</span><small>{r.orders} orders · {r.menuItems} menu items · Submitted {date(r.createdAt)}</small></div><span className="order-status">{r.status}</span>{r.status !== "ACTIVE" ? <button className="btn" disabled={saving === r.id} onClick={() => void setRestaurantStatus(r.id, "ACTIVE")}>Approve</button> : <button className="small-link danger-link" disabled={saving === r.id} onClick={() => void setRestaurantStatus(r.id, "SUSPENDED")}>Suspend</button>}{r.status === "SUSPENDED" && <button className="small-link" disabled={saving === r.id} onClick={() => void setRestaurantStatus(r.id, "ACTIVE")}>Reactivate</button>}</div>)}</div> : <div className="portal-placeholder"><h2>No restaurant applications yet</h2><p>Partner registrations will be listed here.</p></div>}
          </>}
          {tab === "Customers" && <>
            <div className="portal-section-title"><h2>Customer accounts</h2><span>{data.customers.length} recent accounts</span></div>
            {data.customers.length ? <div className="order-list">{data.customers.map(c => <div className="order-row" key={c.id}><div><strong>{c.fullName}</strong><span>{c.email}{c.phone ? " · " + c.phone : ""}</span><small>Joined {date(c.createdAt)}</small></div><span className="order-status">{c.orders} orders</span></div>)}</div> : <div className="portal-placeholder"><h2>No customers registered yet</h2></div>}
          </>}
          {tab === "Riders" && <>
            <div className="portal-section-title"><h2>Create rider account</h2><span>Admin-managed onboarding</span></div>
            <form className="restaurant-menu-form" onSubmit={createRider}>
              <label>Full name<input required minLength={3} value={riderForm.fullName} onChange={e=>setRiderForm(v=>({...v,fullName:e.target.value}))}/></label>
              <label>Email<input required type="email" value={riderForm.email} onChange={e=>setRiderForm(v=>({...v,email:e.target.value}))}/></label>
              <label>Username<input required minLength={3} maxLength={24} pattern="[a-z0-9_]+" value={riderForm.username} onChange={e=>setRiderForm(v=>({...v,username:e.target.value.toLowerCase()}))}/></label>
              <label>Phone<input required type="tel" minLength={7} value={riderForm.phone} onChange={e=>setRiderForm(v=>({...v,phone:e.target.value}))}/></label>
              <label>Vehicle type<input value={riderForm.vehicleType} onChange={e=>setRiderForm(v=>({...v,vehicleType:e.target.value}))} placeholder="Motorcycle, bicycle, car"/></label>
              <label>Temporary password<input required type="password" minLength={12} value={riderForm.password} onChange={e=>setRiderForm(v=>({...v,password:e.target.value}))} placeholder="At least 12 characters"/></label>
              <button className="btn" type="submit" disabled={creatingRider}>{creatingRider ? "Creating rider…" : "+ Create rider account"}</button>
            </form>
            <div className="portal-section-title"><h2>Rider accounts</h2><span>{data.riders.length} registered rider profiles</span></div>
            {data.riders.length ? <div className="order-list">{data.riders.map(r => <div className="order-row" key={r.id}><div><strong>{r.name}</strong><span>{r.email}{r.phone ? " · " + r.phone : ""}</span></div><span className="order-status">{r.available ? "Available" : "Offline"}</span><span>{r.deliveries} deliveries</span></div>)}</div> : <div className="portal-placeholder"><h2>No rider profiles yet</h2><p>Riders will appear here after rider registration is implemented.</p></div>}
          </>}
          {tab === "Orders" && <>
            <div className="portal-section-title"><h2>Platform orders</h2><span>{data.orders.length} latest orders</span></div>
            {data.orders.length ? <div className="order-list">{data.orders.map(o => <div className="order-row" key={o.id}><div><strong>{o.number}</strong><span>{o.customer} · {o.customerEmail} · {o.restaurant}</span><small>{date(o.createdAt)} · Rider: {o.rider || "Not assigned"}</small></div><div><span className="order-status">{o.status.replaceAll("_", " ")}</span><small>Payment: {o.payment}</small></div><strong>{money(o.totalNaira)}</strong></div>)}</div> : <div className="portal-placeholder"><h2>No orders recorded</h2></div>}
          </>}
          {tab === "Payments" && <>
            <div className="portal-section-title"><h2>Payment records</h2><span>{data.payments.length} latest transactions</span></div>
            {data.payments.length ? <div className="order-list">{data.payments.map(p => <div className="order-row" key={p.id}><div><strong>{p.orderNumber} · {p.customer}</strong><span>{p.reference} · {p.provider}</span><small>{date(p.createdAt)}</small></div><span className="order-status">{p.status}</span><strong>{money(p.amountNaira)}</strong></div>)}</div> : <div className="portal-placeholder"><h2>No payment records yet</h2><p>Transactions will appear here after checkout and payment processing are connected.</p></div>}
          </>}
        </>}
      </div>
    </main>
  </div>;
}
