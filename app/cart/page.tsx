"use client";
import { useEffect,useState } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft,faMinus,faPlus,faTrash } from "@fortawesome/free-solid-svg-icons";
import type { CartLine } from "../../lib/demo-menu";
import { readCart,saveCart,changeCartQuantity,cartSubtotal } from "../../lib/cart";
export default function CartPage(){
 const [lines,setLines]=useState<CartLine[]>([]);
 useEffect(()=>{const refresh=()=>setLines(readCart());refresh();window.addEventListener("cravely-cart-updated",refresh);return()=>window.removeEventListener("cravely-cart-updated",refresh)},[]);
 const subtotal=cartSubtotal(lines);const delivery=lines.length?Math.max(...lines.map(line=>line.deliveryFee??500)):0;
 const update=(id:string,qty:number)=>{changeCartQuantity(id,qty);setLines(readCart())};
 const clear=()=>{saveCart([]);setLines([])};
 return <main className="ordering-page"><header className="order-topbar"><div className="container order-topbar-inner"><Link href="/" className="order-back"><FontAwesomeIcon icon={faArrowLeft}/> Continue browsing</Link><span className="order-brand">cravely<span>.</span></span></div></header><div className="container cart-layout"><section><span className="order-kicker">YOUR SELECTION</span><h1 className="cart-title">Your cart</h1><p className="cart-subtitle">Everything you picked, in one place.</p>{!lines.length?<div className="cart-empty"><div>🛍️</div><h2>Your cart is waiting</h2><p>Add something delicious from our demo restaurants.</p><Link href="/" className="order-primary-link">Explore restaurants</Link></div>:<><div className="cart-lines">{lines.map(line=><article className="cart-line" key={line.itemId}><img src={line.image} alt={line.name}/><div className="cart-line-info"><span>{line.restaurantName}</span><h3>{line.name}</h3><strong>₦{line.price.toLocaleString("en-NG")}</strong></div><div className="quantity-control"><button onClick={()=>update(line.itemId,line.quantity-1)} aria-label="Decrease quantity"><FontAwesomeIcon icon={faMinus}/></button><b>{line.quantity}</b><button onClick={()=>update(line.itemId,line.quantity+1)} aria-label="Increase quantity"><FontAwesomeIcon icon={faPlus}/></button></div><button className="remove-line" onClick={()=>update(line.itemId,0)} aria-label="Remove item"><FontAwesomeIcon icon={faTrash}/></button></article>)}</div><button className="clear-cart" onClick={clear}>Clear cart</button></>}</section>{!!lines.length&&<aside className="cart-summary"><h2>Order summary</h2><div><span>Subtotal</span><strong>₦{subtotal.toLocaleString("en-NG")}</strong></div><div><span>Estimated delivery</span><strong>₦{delivery.toLocaleString("en-NG")}</strong></div><div className="cart-total"><span>Total</span><strong>₦{(subtotal+delivery).toLocaleString("en-NG")}</strong></div><p>Delivery fee is an illustrative estimate.</p><Link href="/checkout" className="order-primary-link">Continue to checkout</Link></aside>}</div></main>
}
