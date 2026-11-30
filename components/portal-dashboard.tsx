"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

type Role = "ADMIN" | "CUSTOMER" | "RESTAURANT" | "RIDER";
type Props = { role: Role; username: string };

const meals = [
  { id: 1, name: "Smoky party jollof rice", restaurant: "Rice Republic", price: 4500, image: "https://images.unsplash.com/photo-1512058564366-18510be2db19?w=700&q=80", category: "Rice" },
  { id: 2, name: "Amala, ewedu & gbegiri", restaurant: "Mama's Kitchen", price: 3800, image: "https://images.unsplash.com/photo-1547592180-85f173990554?w=700&q=80", category: "Local" },
  { id: 3, name: "Grilled chicken platter", restaurant: "Grill District", price: 6500, image: "https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?w=700&q=80", category: "Grills" },
  { id: 4, name: "Classic beef burger", restaurant: "Bun & Beyond", price: 5200, image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=700&q=80", category: "Fast food" }
];

const roleDetails: Record<Role, { title: string; subtitle: string; links: string[] }> = {
  ADMIN: { title: "Platform overview", subtitle: "Your Cravely operations at a glance.", links: ["Overview", "Customers", "Restaurants", "Riders", "Orders", "Payments", "Reports", "Settings"] },
  CUSTOMER: { title: "Your food corner", subtitle: "Find something delicious around Ibadan.", links: ["Discover food", "My orders", "Saved addresses", "Account"] },
  RESTAURANT: { title: "Restaurant workspace", subtitle: "Manage your menu and incoming orders.", links: ["Overview", "Orders", "Menu", "Availability", "Sales"] },
  RIDER: { title: "Rider workspace", subtitle: "Your deliveries and daily activity.", links: ["Available jobs", "My deliveries", "Earnings", "Profile"] }
};

export default function PortalDashboard({ role, username }: Props) {
  const details = roleDetails[role];
  const [cart, setCart] = useState<Record<number, number>>({});
  const [activeTab, setActiveTab] = useState(details.links[0]);
  const [orderStates, setOrderStates] = useState(["New", "Preparing", "Ready for pickup"]);
  const [notice, setNotice] = useState("");
  const totalItems = Object.values(cart).reduce((sum, quantity) => sum + quantity, 0);
  const total = useMemo(() => meals.reduce((sum, meal) => sum + meal.price * (cart[meal.id] || 0), 0), [cart]);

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
      <Link href="/" className="brand"><span className="brand-mark">c</span>cravely<span style={{color:"var(--orange)"}}>.</span></Link>
      <div className="portal-label">{role === "ADMIN" ? "ADMINISTRATION" : role + " PORTAL"}</div>
      <nav className="portal-nav">{details.links.map(link => <button key={link} className={activeTab === link ? "selected" : ""} onClick={() => setActiveTab(link)}>{link}</button>)}</nav>
      <div className="sidebar-bottom"><div className="user-chip"><span className="avatar">{username.slice(0,1).toUpperCase()}</span><div><strong>{username}</strong><small>{role.toLowerCase()}</small></div></div><button className="logout-button" onClick={logout}>↗ &nbsp;Sign out</button></div>
    </aside>
    <main className="portal-main">
      <header className="portal-topbar"><div><span className="portal-city">⌖ &nbsp;Ibadan, Nigeria</span><span className="demo-badge">DEMO MODE</span></div><div className="portal-top-right">Good day, {username}</div></header>
      <div className="portal-content">
        <div className="portal-heading"><div><div className="section-kicker">{role === "ADMIN" ? "CRAVELY CONTROL CENTRE" : "YOUR CRAVELY SPACE"}</div><h1>{activeTab === details.links[0] ? details.title : activeTab}</h1><p>{details.subtitle}</p></div>{role === "CUSTOMER" && <div className="cart-total">🛍 {totalItems} items · ₦{total.toLocaleString("en-NG")}</div>}</div>
        {notice && <div className="success-note">{notice}</div>}

        {role === "CUSTOMER" && activeTab === "Discover food" && <>
          <div className="portal-banner"><div><span>MADE FOR YOUR CRAVINGS</span><h2>Something delicious<br/>is just around the corner.</h2><p>Discover meals from local kitchens around Ibadan.</p></div><div className="banner-symbol">✳</div></div>
          <div className="portal-section-title"><h2>Popular around you</h2><span>Sample menu · Ibadan</span></div>
          <div className="meal-grid">{meals.map(meal=><article className="meal-card" key={meal.id}><img src={meal.image} alt={meal.name}/><div className="meal-card-body"><small>{meal.restaurant}</small><h3>{meal.name}</h3><div className="meal-card-bottom"><strong>₦{meal.price.toLocaleString("en-NG")}</strong><button onClick={()=>setCart(c=>({...c,[meal.id]:(c[meal.id]||0)+1}))}>+ Add</button></div>{cart[meal.id] ? <small className="quantity-note">{cart[meal.id]} in your basket</small> : null}</div></article>)}</div>
          <div className="checkout-strip"><div><strong>Your basket</strong><span>{totalItems} items · ₦{total.toLocaleString("en-NG")}</span></div><button className="btn" disabled={!totalItems} onClick={()=>setNotice("Checkout will be enabled after the database, address and Paystack integrations are connected.")}>Continue to checkout →</button></div>
        </>}

        {role === "CUSTOMER" && activeTab !== "Discover food" && <div className="portal-placeholder"><div className="placeholder-icon">✦</div><h2>{activeTab}</h2><p>This section is prepared for the next integration milestone. Customer data and order history will load after the database is connected.</p></div>}

        {role === "ADMIN" && <>
          <div className="stats-grid">{[["Total orders","0","↗"],["Registered customers","1 demo","♙"],["Partner restaurants","0","⌂"],["Platform revenue","₦0","₦"]].map(([label,value,icon])=><div className="stat-card" key={label}><span>{label}</span><strong>{value}</strong><small>{icon} Live figures activate with database connection</small></div>)}</div>
          <div className="portal-section-title"><h2>Portal previews</h2><span>Switch between the demo workspaces</span></div>
          <div className="portal-shortcuts"><a href="/customer">Customer portal ↗</a><a href="/restaurant">Restaurant portal ↗</a><a href="/rider">Rider portal ↗</a></div>
          <div className="portal-section-title"><h2>Platform management</h2><span>Administration modules</span></div>
          <div className="module-grid">{["Customer accounts","Restaurant approvals","Rider verification","Order management","Payment records","Delivery zones","Commission settings","Platform reports"].map((item,i)=><button className="module-card" key={item} onClick={()=>setActiveTab(item)}><span>{["♙","⌂","🚴","▤","₦","⌖","％","▥"][i]}</span><strong>{item}</strong><small>Open management module →</small></button>)}</div>
          <div className="portal-placeholder compact"><h2>{activeTab === "Overview" ? "System activity" : activeTab}</h2><p>{activeTab === "Overview" ? "No live transactions yet. Connect your database to begin managing real customers, restaurants, riders and orders." : "This management workspace is ready for its database-backed implementation."}</p></div>
        </>}

        {role === "RESTAURANT" && <>
          <div className="stats-grid">{[["Today's orders","3"],["Preparing","1"],["Completed","0"],["Today's sales","₦0"]].map(([a,b])=><div className="stat-card" key={a}><span>{a}</span><strong>{b}</strong><small>Demo workspace</small></div>)}</div>
          <div className="portal-section-title"><h2>Incoming orders</h2><span>Sample orders</span></div>
          <div className="order-list">{orderStates.map((state,i)=><div className="order-row" key={i}><div><strong>CRV-100{i+1}</strong><span>{["Jollof rice · 2 items","Chicken wrap · 1 item","Amala combo · 3 items"][i]}</span></div><span className="order-status">{state}</span><select value={state} onChange={e=>updateOrder(i,e.target.value)}><option>New</option><option>Accepted</option><option>Preparing</option><option>Ready for pickup</option><option>Completed</option></select></div>)}</div>
          <div className="portal-placeholder compact"><h2>Menu management</h2><p>Add meals, descriptions, prices, photos and availability when the restaurant database module is connected.</p></div>
        </>}

        {role === "RIDER" && <>
          <div className="stats-grid">{[["Available jobs","2"],["Active delivery","0"],["Completed today","0"],["Today's earnings","₦0"]].map(([a,b])=><div className="stat-card" key={a}><span>{a}</span><strong>{b}</strong><small>Demo workspace</small></div>)}</div>
          <div className="portal-section-title"><h2>Delivery opportunities</h2><span>Sample delivery queue</span></div>
          <div className="delivery-card"><div><span className="section-kicker">DELIVERY · CRV-2041</span><h3>Rice Republic</h3><p>Pickup: Bodija, Ibadan</p><p>Drop-off: UI / Agbowo area</p></div><button className="btn" onClick={()=>setNotice("Delivery accepted in this demo. Rider assignment will be saved when the database is connected.")}>Accept delivery</button></div>
          <div className="delivery-card"><div><span className="section-kicker">DELIVERY · CRV-2042</span><h3>Mama's Kitchen</h3><p>Pickup: Challenge, Ibadan</p><p>Drop-off: Ring Road area</p></div><button className="btn btn-outline" onClick={()=>setNotice("Delivery details opened in demo mode.")}>View details</button></div>
        </>}
      </div>
    </main>
  </div>;
}