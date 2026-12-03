import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
export const runtime = "nodejs";
export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "CUSTOMER") return NextResponse.json({ error: "Please sign in as a customer before checkout." }, { status: 401 });
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) return NextResponse.json({ error: "Online payment is not configured yet. Please contact Cravely support." }, { status: 503 });
  try {
    const body = await request.json();
    const lines = Array.isArray(body.items) ? body.items : [];
    const recipient = String(body.recipient || "").trim();
    const phone = String(body.phone || "").trim();
    const addressLine = String(body.addressLine || "").trim();
    const area = String(body.area || "").trim();
    const notes = String(body.notes || "").trim().slice(0, 500);
    const riderId = String(body.riderId || "").trim();
    if (!riderId) return NextResponse.json({ error: "Choose an available delivery rider before continuing." }, { status: 400 });
    if (!lines.length || lines.length > 50) return NextResponse.json({ error: "Your cart is empty or contains too many items." }, { status: 400 });
    if (recipient.length < 2 || phone.length < 7 || addressLine.length < 5 || area.length < 2) return NextResponse.json({ error: "Enter your name, valid phone number, street address and area." }, { status: 400 });
    const quantities = new Map<string, number>();
    for (const line of lines) { const id = String(line.itemId || ""); const quantity = Number(line.quantity); if (!id || !Number.isInteger(quantity) || quantity < 1 || quantity > 20) return NextResponse.json({ error: "One or more cart items are invalid." }, { status: 400 }); quantities.set(id, (quantities.get(id) || 0) + quantity); }
    const menuItems = await prisma.menuItem.findMany({ where: { id: { in: [...quantities.keys()] }, isAvailable: true, restaurant: { status: "ACTIVE", isOpen: true, city: { slug: "ibadan", isActive: true } } }, include: { restaurant: true } });
    if (menuItems.length !== quantities.size) return NextResponse.json({ error: "Some food items are no longer available. Refresh your cart and try again." }, { status: 409 });
    if (new Set(menuItems.map(item => item.restaurantId)).size !== 1) return NextResponse.json({ error: "Please place separate orders for food from different restaurants." }, { status: 400 });
    const restaurant = menuItems[0].restaurant;
    const subtotalKobo = menuItems.reduce((sum, item) => sum + item.priceKobo * quantities.get(item.id)!, 0);
    const deliveryFeeKobo = 50000;
    const totalKobo = subtotalKobo + deliveryFeeKobo;
    const user = await prisma.user.findUnique({ where: { id: session.userId }, select: { id: true, email: true, fullName: true } });
    if (!user) return NextResponse.json({ error: "Customer account not found." }, { status: 404 });
    const address = await prisma.address.create({ data: { userId: user.id, recipient, phone, addressLine, area, cityName: "Ibadan", state: "Oyo", label: "Delivery" } });
    const orderNumber = "CRV-" + Date.now().toString(36).toUpperCase() + "-" + randomBytes(2).toString("hex").toUpperCase();
    const reference = "CRV-" + randomBytes(16).toString("hex");
    const order = await prisma.$transaction(async tx => {
      const reserved = await tx.rider.updateMany({ where: { id: riderId, isAvailable: true, isSuspended: false }, data: { isAvailable: false } });
      if (reserved.count !== 1) throw new Error("That rider is no longer available. Please choose another rider.");
      return tx.order.create({ data: { orderNumber, customerId: user.id, restaurantId: restaurant.id, addressId: address.id, subtotalKobo, deliveryFeeKobo, totalKobo, notes: notes || null, items: { create: menuItems.map(item => ({ menuItemId: item.id, itemName: item.name, unitPriceKobo: item.priceKobo, quantity: quantities.get(item.id)! })) }, delivery: { create: { riderId, reservationExpiresAt: new Date(Date.now() + 15 * 60 * 1000) } }, payment: { create: { reference, amountKobo: totalKobo, provider: "PAYSTACK", status: "PENDING" } } } });
    });
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin;
    const response = await fetch("https://api.paystack.co/transaction/initialize", { method: "POST", headers: { Authorization: "Bearer " + secret, "Content-Type": "application/json" }, body: JSON.stringify({ email: user.email, amount: totalKobo, reference, callback_url: appUrl + "/api/payments/verify", metadata: { orderId: order.id, orderNumber, customerName: user.fullName, restaurant: restaurant.name } }), cache: "no-store" });
    const data = await response.json();
    if (!response.ok || !data.status || !data.data?.authorization_url) { await prisma.$transaction([
      prisma.payment.update({ where: { reference }, data: { status: "FAILED" } }),
      prisma.order.update({ where: { id: order.id }, data: { status: "CANCELLED" } }),
      prisma.delivery.update({ where: { orderId: order.id }, data: { riderId: null, reservationExpiresAt: null } }),
      prisma.rider.update({ where: { id: riderId }, data: { isAvailable: true } })
    ]); return NextResponse.json({ error: data.message || "Unable to start payment. Please try again." }, { status: 502 }); }
    return NextResponse.json({ authorizationUrl: data.data.authorization_url, orderNumber });
  } catch (error) { console.error("Checkout order creation failed", error); return NextResponse.json({ error: "We could not create your order. Please try again." }, { status: 500 }); }
}