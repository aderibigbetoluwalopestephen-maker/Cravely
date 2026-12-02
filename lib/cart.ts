import { CART_KEY, type CartLine } from "./demo-menu";
export function readCart(): CartLine[] {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(window.localStorage.getItem(CART_KEY) || "[]") as CartLine[]; } catch { return []; }
}
export function saveCart(lines: CartLine[]) {
  window.localStorage.setItem(CART_KEY, JSON.stringify(lines));
  window.dispatchEvent(new Event("cravely-cart-updated"));
}
export function addCartItem(line: Omit<CartLine,"quantity">) {
  const cart = readCart();
  const existing = cart.find((entry) => entry.itemId === line.itemId);
  if (existing) existing.quantity += 1;
  else cart.push({...line, quantity:1});
  saveCart(cart);
}
export function changeCartQuantity(itemId:string, quantity:number) {
  const cart = readCart().map((line) => line.itemId === itemId ? {...line, quantity} : line).filter((line) => line.quantity > 0);
  saveCart(cart);
}
export function cartCount(lines:CartLine[]) { return lines.reduce((sum,line) => sum + line.quantity,0); }
export function cartSubtotal(lines:CartLine[]) { return lines.reduce((sum,line) => sum + line.price * line.quantity,0); }
