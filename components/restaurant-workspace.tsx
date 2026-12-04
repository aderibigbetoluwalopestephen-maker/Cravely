"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";

type MenuItem = { id: string; name: string; description: string | null; category: string; price: number; image: string | null; available: boolean };
type Order = { id: string; orderNumber: string; status: string; total: number; createdAt: string; customer: string; phone: string | null; items: { name: string; quantity: number }[]; rider: { name: string; phone: string | null; rating: number; reviewCount: number } | null };
type Workspace = { restaurant: { id: string; name: string; address: string; image: string | null; description: string | null; status: string; isOpen: boolean }; menu: MenuItem[]; orders: Order[] };
type Tab = "Overview" | "Orders" | "Menu" | "Availability" | "Sales";

const money = (value: number) => "₦" + value.toLocaleString("en-NG", { maximumFractionDigits: 2 });

export default function RestaurantWorkspace({ username }: { username: string }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [tab, setTab] = useState<Tab>("Overview");
  const [data, setData] = useState<Workspace | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [meal, setMeal] = useState({ name: "", category: "Rice", description: "", price: "", imageUrl: "" });
  const [editingId, setEditingId] = useState<string | null>(null);

  async function load() {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/restaurant/workspace", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to load restaurant workspace.");
      setData(result);
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to load workspace."); }
    finally { setLoading(false); }
  }

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => { void load(); }, 20000);
    return () => window.clearInterval(timer);
  }, []);

  async function request(url: string, method: string, body?: unknown) {
    setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch(url, { method, headers: { "Content-Type": "application/json" }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "The action could not be completed.");
      setNotice("Saved successfully.");
      await load();
      return true;
    } catch (err) { setError(err instanceof Error ? err.message : "The action could not be completed."); return false; }
    finally { setSaving(false); }
  }

  async function compressMealPhoto(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/")) { setError("Choose a valid food image."); return; }
    if (file.size > 8 * 1024 * 1024) { setError("Food image must be 8MB or smaller."); return; }
    setError("");
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Could not process this image.");
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      let quality = 0.76;
      let dataUrl = canvas.toDataURL("image/jpeg", quality);
      while (dataUrl.length > 1_000_000 && quality > 0.4) { quality -= 0.08; dataUrl = canvas.toDataURL("image/jpeg", quality); }
      if (dataUrl.length > 1_000_000) throw new Error("This image is too large after compression. Choose another photo.");
      setMeal(current => ({ ...current, imageUrl: dataUrl }));
    } catch (err) { setError(err instanceof Error ? err.message : "Could not process food image."); }
  }

  async function addMeal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const ok = editingId
      ? await request("/api/restaurant/menu/" + editingId, "PATCH", { ...meal, price: Number(meal.price) })
      : await request("/api/restaurant/workspace", "POST", { ...meal, price: Number(meal.price) });
    if (ok) {
      setMeal({ name: "", category: "Rice", description: "", price: "", imageUrl: "" });
      setEditingId(null);
      setNotice(editingId ? "Menu item updated successfully." : "Menu item added successfully.");
    }
  }

  function editMeal(item: MenuItem) {
    setEditingId(item.id);
    setMeal({ name: item.name, category: item.category, description: item.description || "", price: String(item.price), imageUrl: item.image || "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function updateOrder(order: Order, status: string) {
    await request("/api/restaurant/orders/" + order.id, "PATCH", { status });
  }

  const deliveredSales = useMemo(() => data?.orders.filter(order => order.status === "DELIVERED").reduce((sum, order) => sum + order.total, 0) || 0, [data]);
  const pendingOrders = data?.orders.filter(order => ["PENDING", "ACCEPTED", "PREPARING", "READY_FOR_PICKUP"].includes(order.status)).length || 0;

  async function logout() { await fetch("/api/auth/logout", { method: "POST" }); window.location.href = "/login"; }

  return <div className="portal-shell">
    <aside className="portal-sidebar">
      <Link href="/" className="brand brand-logo-link">Cravely</Link>
      <div className="portal-label">RESTAURANT PORTAL</div>
      <button className="mobile-portal-menu-toggle" type="button" aria-label={mobileNavOpen ? "Close navigation menu" : "Open navigation menu"} aria-expanded={mobileNavOpen} aria-controls="restaurant-mobile-navigation-panel" onClick={() => setMobileNavOpen(open => !open)}><span aria-hidden="true">{mobileNavOpen ? "×" : "☰"}</span><span>Menu</span></button>
      <div id="restaurant-mobile-navigation-panel" className={`portal-menu-panel${mobileNavOpen ? " mobile-open" : ""}`}><nav id="restaurant-mobile-navigation" aria-label="Workspace navigation" className={`portal-nav${mobileNavOpen ? " mobile-open" : ""}`}>{(["Overview", "Orders", "Menu", "Availability", "Sales"] as Tab[]).map(item => <button key={item} className={tab === item ? "selected" : ""} onClick={() => { setTab(item); setMobileNavOpen(false); }}>{item}</button>)}</nav><div className="sidebar-bottom"><div className="user-chip"><span className="avatar">{username.slice(0,1).toUpperCase()}</span><div><strong>{username}</strong><small>restaurant owner</small></div></div><button className="logout-button" onClick={logout}>↗ &nbsp;Sign out</button></div></div>
    </aside>
    <nav className="portal-bottom-nav" aria-label="Main navigation">{(["Overview", "Orders", "Menu", "Availability", "Sales"] as Tab[]).map((item, index) => <button key={item} className={tab === item ? "selected" : ""} aria-current={tab === item ? "page" : undefined} onClick={() => { setTab(item); setMobileNavOpen(false); }}><span className="bottom-nav-icon" aria-hidden="true">{["⌂","▤","☷","◉","₦"][index]}</span><span>{item}</span></button>)}</nav>
    <main className="portal-main">
      <header className="portal-topbar"><div><span className="portal-city">⌖ &nbsp;Ibadan, Nigeria</span><span className="demo-badge" style={{background:"#e8f7ed",color:"#176b39"}}>LIVE DATA</span></div><div className="portal-top-right">{data?.restaurant.name || "Restaurant workspace"}</div></header>
      <div className="portal-content">
        <div className="portal-heading"><div style={{display:"flex",alignItems:"center",gap:14}}>{data?.restaurant.image && <img src={data.restaurant.image} alt={data.restaurant.name} style={{width:68,height:68,objectFit:"cover",borderRadius:12}}/>}<div><div className="section-kicker">RESTAURANT MANAGEMENT</div><h1>{tab === "Overview" ? data?.restaurant.name || "Restaurant workspace" : tab}</h1><p>{data?.restaurant.address || "Manage your restaurant on Cravely."}</p></div></div><button className="btn btn-outline" onClick={() => void load()} disabled={loading}>↻ Refresh</button></div>
        {notice && <div className="success-note">{notice}</div>}
        {error && <div className="form-error" role="alert">{error}</div>}
        {loading && !data ? <div className="portal-placeholder"><h2>Loading your restaurant data…</h2><p>Connecting to the Cravely database.</p></div> : null}
        {!loading && !data ? <div className="portal-placeholder"><h2>Workspace unavailable</h2><p>{error || "No restaurant is linked to this account."}</p><Link className="btn" href="/partner/register">Register a restaurant</Link></div> : null}
        {data && <>
          {tab === "Overview" && <>
            <div className="stats-grid">
              <div className="stat-card"><span>Total menu items</span><strong>{data.menu.length}</strong><small>Saved in your restaurant account</small></div>
              <div className="stat-card"><span>Active orders</span><strong>{pendingOrders}</strong><small>Orders requiring attention</small></div>
              <div className="stat-card"><span>All orders</span><strong>{data.orders.length}</strong><small>Records in the database</small></div>
              <div className="stat-card"><span>Delivered sales</span><strong>{money(deliveredSales)}</strong><small>Based on delivered orders</small></div>
            </div>
            <div className="delivery-card restaurant-live-card"><div><span className="section-kicker">RESTAURANT AVAILABILITY</span><h3>{data.restaurant.isOpen ? "Accepting orders" : "Not accepting orders"}</h3><p>{data.restaurant.isOpen ? "Your restaurant is currently marked open." : "Customers cannot place new orders while paused."}</p></div><button className={data.restaurant.isOpen ? "btn btn-outline" : "btn"} disabled={saving} onClick={() => void request("/api/restaurant/status", "PATCH", { isOpen: !data.restaurant.isOpen })}>{data.restaurant.isOpen ? "Pause orders" : "Open restaurant"}</button></div>
            <div className="portal-section-title"><h2>Recent orders</h2><button className="text-action" onClick={() => setTab("Orders")}>View all orders →</button></div>
            {data.orders.length ? <div className="order-list">{data.orders.slice(0,5).map(order => <div className="order-row" key={order.id}><div><strong>{order.orderNumber}</strong><span>{order.customer} · {order.items.map(item => item.quantity + " × " + item.name).join(", ")}</span></div><span className="order-status">{order.status.replaceAll("_"," ")}</span><strong>{money(order.total)}</strong></div>)}</div> : <div className="portal-placeholder compact"><h2>No orders yet</h2><p>Real customer orders will appear here when customers place orders from your restaurant.</p></div>}
          </>}
          {tab === "Orders" && <>
            <div className="portal-section-title"><h2>Orders received</h2><span>{data.orders.length} database records</span></div>
            {data.orders.length ? <div className="order-list">{data.orders.map(order => <div className="order-row" key={order.id}><div><strong>{order.orderNumber}</strong><span>{order.customer}{order.phone ? " · " + order.phone : ""} · {order.items.map(item => item.quantity + " × " + item.name).join(", ")}</span><small>{new Date(order.createdAt).toLocaleString("en-NG")}</small><small>Rider: {order.rider ? order.rider.name + (order.rider.phone ? " · " + order.rider.phone : "") + (order.rider.reviewCount ? " · ★ " + order.rider.rating + " (" + order.rider.reviewCount + ")" : " · New rider") : "Not assigned"}</small></div><strong>{money(order.total)}</strong>{({ PENDING: ["ACCEPTED", "CANCELLED"], ACCEPTED: ["PREPARING", "CANCELLED"], PREPARING: ["READY_FOR_PICKUP", "CANCELLED"] } as Record<string, string[]>)[order.status] ? <select aria-label={"Update " + order.orderNumber} value="" disabled={saving} onChange={e => { if (e.target.value) void updateOrder(order,e.target.value); }}><option value="">Update status…</option>{(({ PENDING: ["ACCEPTED", "CANCELLED"], ACCEPTED: ["PREPARING", "CANCELLED"], PREPARING: ["READY_FOR_PICKUP", "CANCELLED"] } as Record<string, string[]>)[order.status] || []).map(status => <option key={status} value={status}>{status === "READY_FOR_PICKUP" ? "Ready for pickup" : status === "CANCELLED" ? "Cancel order" : status.charAt(0) + status.slice(1).toLowerCase()}</option>)}</select> : <span className="order-status">{order.status.replaceAll("_"," ")}</span>}</div>)}</div> : <div className="portal-placeholder"><h2>No incoming orders</h2><p>When customers place orders, you will be able to accept and update them here.</p></div>}
          </>}
          {tab === "Menu" && <>
            <div className="portal-section-title"><h2>Your menu</h2><span>{data.menu.length} saved items</span></div>
            <form className="restaurant-menu-form" onSubmit={addMeal}>
              <div className="section-kicker">{editingId ? "EDIT MENU ITEM" : "ADD A NEW MEAL"}</div>
              <label>Meal name<input required minLength={2} value={meal.name} onChange={e => setMeal(v => ({...v,name:e.target.value}))} placeholder="e.g. Ofada rice combo"/></label>
              <label>Category<input required value={meal.category} onChange={e => setMeal(v => ({...v,category:e.target.value}))} placeholder="Rice, Swallow, Grills…"/></label>
              <label>Description<input value={meal.description} onChange={e => setMeal(v => ({...v,description:e.target.value}))} placeholder="Describe this meal"/></label>
              <label>Price (₦)<input required type="number" min="1" step="1" value={meal.price} onChange={e => setMeal(v => ({...v,price:e.target.value}))} placeholder="4500"/></label>
              <label>Food photo <span className="auth-muted">(optional · JPG, PNG or WEBP, max 8MB)</span><input type="file" accept="image/*" onChange={e => void compressMealPhoto(e.target.files?.[0])}/></label>
              {meal.imageUrl && <div><img src={meal.imageUrl} alt="Food preview" style={{width:110,height:90,objectFit:"cover",borderRadius:10}}/><button type="button" className="small-link danger-link" onClick={() => setMeal(v => ({...v,imageUrl:""}))}>Remove photo</button></div>}
              <div style={{display:"flex",gap:10,flexWrap:"wrap"}}><button className="btn" type="submit" disabled={saving}>{saving ? "Saving…" : editingId ? "Save changes" : "+ Add menu item"}</button>{editingId && <button type="button" className="btn btn-outline" onClick={() => { setEditingId(null); setMeal({ name: "", category: "Rice", description: "", price: "", imageUrl: "" }); }}>Cancel edit</button>}</div>
            </form>
            {data.menu.length ? <div className="restaurant-menu-list">{data.menu.map(item => <div className="restaurant-menu-row" key={item.id}>{item.image && <img src={item.image} alt={item.name} style={{width:64,height:64,objectFit:"cover",borderRadius:10}}/>}<div><strong>{item.name}</strong><span>{item.category} · {money(item.price)}</span>{item.description && <small>{item.description}</small>}</div><span className={item.available ? "availability-on" : "availability-off"}>{item.available ? "Available" : "Unavailable"}</span><button className="small-link" disabled={saving} onClick={() => editMeal(item)}>Edit / photo</button><button className="small-link" disabled={saving} onClick={() => void request("/api/restaurant/menu/" + item.id,"PATCH",{available:!item.available})}>{item.available ? "Mark unavailable" : "Make available"}</button><button className="small-link danger-link" disabled={saving} onClick={() => { if (window.confirm("Remove " + item.name + " from your menu?")) void request("/api/restaurant/menu/" + item.id,"DELETE"); }}>Remove</button></div>)}</div> : <div className="portal-placeholder compact"><h2>Your menu is empty</h2><p>Add your first meal using the form above.</p></div>}
          </>}
          {tab === "Availability" && <div className="portal-placeholder"><div className="placeholder-icon">◷</div><h2>{data.restaurant.isOpen ? "Your restaurant is open" : "Your restaurant is paused"}</h2><p>This setting is saved to the Cravely database and applies across devices.</p><button className={data.restaurant.isOpen ? "btn btn-outline" : "btn"} disabled={saving} onClick={() => void request("/api/restaurant/status","PATCH",{isOpen:!data.restaurant.isOpen})}>{data.restaurant.isOpen ? "Pause incoming orders" : "Resume incoming orders"}</button></div>}
          {tab === "Sales" && <><div className="stats-grid"><div className="stat-card"><span>Delivered sales</span><strong>{money(deliveredSales)}</strong><small>Only delivered orders</small></div><div className="stat-card"><span>Delivered orders</span><strong>{data.orders.filter(o => o.status === "DELIVERED").length}</strong><small>Completed deliveries</small></div><div className="stat-card"><span>Average delivered order</span><strong>{money(data.orders.filter(o => o.status === "DELIVERED").length ? deliveredSales / data.orders.filter(o => o.status === "DELIVERED").length : 0)}</strong><small>Calculated from real records</small></div></div><div className="portal-placeholder compact"><h2>Sales report</h2><p>These totals are calculated from this restaurant&apos;s database orders. Payment settlement and downloadable reports will be added with the payment integration.</p></div></>}
        </>}
      </div>
    </main>
  </div>;
}
