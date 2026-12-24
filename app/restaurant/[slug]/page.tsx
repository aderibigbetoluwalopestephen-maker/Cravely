"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft,faCartShopping,faClock,faMotorcycle,faPlus,faStar,faCheck,faHeart } from "@fortawesome/free-solid-svg-icons";
import { demoRestaurants, type DemoRestaurant } from "../../../lib/demo-menu";
import { addCartItem, readCart, cartCount } from "../../../lib/cart";

export default function RestaurantMenuPage() {
  const params = useParams<{slug:string}>();
  const demoRestaurant = demoRestaurants.find((entry) => entry.slug === params.slug);
  const [liveRestaurant, setLiveRestaurant] = useState<DemoRestaurant | null>(null);
  const restaurant = liveRestaurant || demoRestaurant;
  const [activeCategory,setActiveCategory] = useState("All");
  const [added,setAdded] = useState("");
  const [count,setCount] = useState(0);
  const [favourites,setFavourites] = useState<string[]>([]);
  useEffect(()=>{try{setFavourites(JSON.parse(localStorage.getItem("cravely-favourites")||"[]"));}catch{}},[]);
  useEffect(() => { let active = true; fetch("/api/restaurants/" + encodeURIComponent(params.slug), { cache: "no-store" }).then(async response => { if (!response.ok) return null; const result = await response.json(); return result.restaurant as DemoRestaurant; }).then(value => { if (active && value) setLiveRestaurant(value); }).catch(() => {}); return () => { active = false; }; }, [params.slug]);
  const toggleFavourite=(id:string)=>{const next=favourites.includes(id)?favourites.filter(x=>x!==id):[...favourites,id];setFavourites(next);localStorage.setItem("cravely-favourites",JSON.stringify(next));};
  const categories = useMemo(() => restaurant ? ["All",...Array.from(new Set(restaurant.menu.map(item=>item.category)))] : ["All"],[restaurant]);
  if (!restaurant) return <main className="ordering-page"><div className="container"><h1>Restaurant not found</h1><Link className="order-back" href="/">Back to Cravely</Link></div></main>;
  const visible = restaurant.menu.filter(item => activeCategory === "All" || item.category === activeCategory);
  const add = (item: typeof restaurant.menu[number]) => {
    addCartItem({itemId:item.id,restaurantSlug:restaurant.slug,restaurantName:restaurant.name,name:item.name,price:item.price,image:item.image,deliveryFee:restaurant.fee});
    setCount(cartCount(readCart())); setAdded(item.id); window.setTimeout(()=>setAdded(""),1200);
  };
  return <main className="ordering-page">
    <header className="order-topbar"><div className="container order-topbar-inner"><Link href="/" className="order-back"><FontAwesomeIcon icon={faArrowLeft}/> Back to discover</Link><Link href="/cart" className="order-cart-link"><FontAwesomeIcon icon={faCartShopping}/> Cart <span>{count || cartCount(readCart())}</span></Link></div></header>
    <div className="container">
      <div className="menu-hero"><img src={restaurant.image} alt={restaurant.name}/><div className="menu-hero-shade"/><div className="menu-hero-content"><span className="menu-demo-label">DEMO RESTAURANT</span><h1>{restaurant.name}</h1><p>{restaurant.description}</p><div className="menu-meta"><span><FontAwesomeIcon icon={faStar}/> {restaurant.rating}</span><span><FontAwesomeIcon icon={faClock}/> {restaurant.time}</span><span><FontAwesomeIcon icon={faMotorcycle}/> ₦{restaurant.fee.toLocaleString("en-NG")} delivery</span></div></div></div>
      <div className="menu-heading"><div><span className="order-kicker">MADE FRESH, JUST FOR YOU</span><h2>Explore the menu</h2><p>Choose your favourites and add them to your cart.</p></div><div className="menu-heading-actions"><span className="menu-demo-note">Illustrative menu & pricing</span><Link href="/account" className="menu-favourites-link">My account</Link></div></div>
      <div className="menu-category-tabs">{categories.map(category=><button key={category} className={activeCategory===category?"active":""} onClick={()=>setActiveCategory(category)}>{category}</button>)}</div>
      <div className="menu-items-grid">{visible.map(item=><article className="menu-item-card" key={item.id}><img src={item.image} alt={item.name}/><div className="menu-item-body"><div className="menu-item-title"><h3>{item.name}</h3><div className="menu-item-tags">{item.popular && <span>Popular</span>}<button className={favourites.includes(item.id)?"favourite-button saved":"favourite-button"} onClick={()=>toggleFavourite(item.id)} aria-label={favourites.includes(item.id)?"Remove from favourites":"Save to favourites"}><FontAwesomeIcon icon={faHeart}/></button></div></div><p>{item.description}</p><div className="menu-item-bottom"><strong>₦{item.price.toLocaleString("en-NG")}</strong><button onClick={()=>add(item)} aria-label={`Add ${item.name} to cart`}>{added===item.id?<FontAwesomeIcon icon={faCheck}/>:<FontAwesomeIcon icon={faPlus}/>} {added===item.id?"Added":"Add"}</button></div></div></article>)}</div>
      <p className="menu-disclaimer">This is a product demonstration. Restaurant availability, menu items, prices, ratings and delivery fees are sample data and are not live offers.</p>
    </div>
  </main>;
}
