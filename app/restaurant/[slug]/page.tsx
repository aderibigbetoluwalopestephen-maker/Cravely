"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft, faCartShopping, faPlus, faCheck, faHeart } from "@fortawesome/free-solid-svg-icons";
import { addCartItem, readCart, cartCount } from "../../../lib/cart";

type MenuItem = { id: string; name: string; description: string; price: number; image: string; category: string };
type Restaurant = { slug: string; name: string; cuisine: string; image: string; description: string; menu: MenuItem[] };

export default function RestaurantMenuPage() {
  const params = useParams<{ slug: string }>();
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [added, setAdded] = useState("");
  const [count, setCount] = useState(0);
  const [favourites, setFavourites] = useState<string[]>([]);

  useEffect(() => {
    try { setFavourites(JSON.parse(localStorage.getItem("cravely-favourites") || "[]")); } catch { setFavourites([]); }
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch("/api/restaurants/" + encodeURIComponent(params.slug), { cache: "no-store" })
      .then(async response => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "This restaurant is not available.");
        return result.restaurant as Restaurant;
      })
      .then(value => { if (active) { setRestaurant(value); setError(""); } })
      .catch(reason => { if (active) setError(reason instanceof Error ? reason.message : "Unable to load this restaurant."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [params.slug]);

  const categories = useMemo(() => restaurant ? ["All", ...Array.from(new Set(restaurant.menu.map(item => item.category)))] : ["All"], [restaurant]);
  const visible = restaurant?.menu.filter(item => activeCategory === "All" || item.category === activeCategory) || [];

  const toggleFavourite = (id: string) => {
    const next = favourites.includes(id) ? favourites.filter(value => value !== id) : [...favourites, id];
    setFavourites(next);
    localStorage.setItem("cravely-favourites", JSON.stringify(next));
  };

  const add = (item: MenuItem) => {
    if (!restaurant) return;
    addCartItem({ itemId: item.id, restaurantSlug: restaurant.slug, restaurantName: restaurant.name, name: item.name, price: item.price, image: item.image });
    setCount(cartCount(readCart()));
    setAdded(item.id);
    window.setTimeout(() => setAdded(""), 1200);
  };

  if (loading) return <main className="ordering-page"><div className="container"><p>Loading restaurant menu…</p></div></main>;
  if (error || !restaurant) return <main className="ordering-page"><div className="container"><h1>Restaurant unavailable</h1><p>{error || "This restaurant could not be found."}</p><Link className="order-back" href="/">Back to Cravely</Link></div></main>;

  return <main className="ordering-page">
    <header className="order-topbar"><div className="container order-topbar-inner"><Link href="/" className="order-back"><FontAwesomeIcon icon={faArrowLeft}/> Back to discover</Link><Link href="/cart" className="order-cart-link"><FontAwesomeIcon icon={faCartShopping}/> Cart <span>{count || cartCount(readCart())}</span></Link></div></header>
    <div className="container">
      <div className="menu-hero">
        {restaurant.image ? <img src={restaurant.image} alt={restaurant.name}/> : <div className="menu-hero-placeholder" />}
        <div className="menu-hero-shade"/>
        <div className="menu-hero-content"><h1>{restaurant.name}</h1><p>{restaurant.description}</p><div className="menu-meta"><span>{restaurant.cuisine}</span></div></div>
      </div>
      <div className="menu-heading"><div><span className="order-kicker">ORDER FROM THIS RESTAURANT</span><h2>Explore the menu</h2><p>Choose available items and add them to your cart.</p></div><div className="menu-heading-actions"><Link href="/account" className="menu-favourites-link">My account</Link></div></div>
      {categories.length > 1 && <div className="menu-category-tabs">{categories.map(category => <button key={category} className={activeCategory === category ? "active" : ""} onClick={() => setActiveCategory(category)}>{category}</button>)}</div>}
      {visible.length ? <div className="menu-items-grid">{visible.map(item => <article className="menu-item-card" key={item.id}>
        {item.image ? <img src={item.image} alt={item.name}/> : <div className="menu-item-image-placeholder" />}
        <div className="menu-item-body"><div className="menu-item-title"><h3>{item.name}</h3><div className="menu-item-tags"><button className={favourites.includes(item.id) ? "favourite-button saved" : "favourite-button"} onClick={() => toggleFavourite(item.id)} aria-label={favourites.includes(item.id) ? "Remove from favourites" : "Save to favourites"}><FontAwesomeIcon icon={faHeart}/></button></div></div><p>{item.description}</p><div className="menu-item-bottom"><strong>₦{item.price.toLocaleString("en-NG")}</strong><button onClick={() => add(item)} aria-label={`Add ${item.name} to cart`}>{added === item.id ? <FontAwesomeIcon icon={faCheck}/> : <FontAwesomeIcon icon={faPlus}/>} {added === item.id ? "Added" : "Add"}</button></div></div>
      </article>)}</div> : <div className="portal-placeholder"><h2>No available menu items</h2><p>This restaurant has not published any available items yet. Please check back later.</p></div>}
    </div>
  </main>;
}
