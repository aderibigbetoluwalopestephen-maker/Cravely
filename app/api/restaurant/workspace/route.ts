import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session || (session.role !== "RESTAURANT" && session.role !== "ADMIN")) return NextResponse.json({ error: "Not authorised." }, { status: 401 });
  const restaurant = await prisma.restaurant.findFirst({
    where: session.role === "ADMIN" ? {} : { ownerId: session.userId },
    orderBy: { createdAt: "desc" },
    include: { menuItems: { include: { category: true }, orderBy: { createdAt: "desc" } }, orders: { where: { payment: { is: { status: "SUCCESSFUL" } } }, include: { customer: { select: { fullName: true, phone: true } }, items: true, delivery: { include: { rider: { include: { user: { select: { fullName: true, phone: true } }, reviews: { select: { rating: true } } } } } } }, orderBy: { createdAt: "desc" }, take: 100 } }
  });
  if (!restaurant) return NextResponse.json({ error: "No restaurant is linked to this account." }, { status: 404 });
  return NextResponse.json({
    restaurant: { id: restaurant.id, name: restaurant.name, address: restaurant.address, image: restaurant.imageUrl, description: restaurant.description, status: restaurant.status, isOpen: restaurant.isOpen },
    menu: restaurant.menuItems.map(item => ({ id: item.id, name: item.name, description: item.description, category: item.category?.name || "Other", price: item.priceKobo / 100, image: item.imageUrl, available: item.isAvailable })),
    orders: restaurant.orders.map(order => ({ id: order.id, orderNumber: order.orderNumber, status: order.status, total: order.totalKobo / 100, createdAt: order.createdAt, customer: order.customer.fullName, phone: order.customer.phone, items: order.items.map(item => ({ name: item.itemName, quantity: item.quantity })), rider: order.delivery?.rider ? { name: order.delivery.rider.user.fullName, phone: order.delivery.rider.user.phone, rating: order.delivery.rider.reviews.length ? Number((order.delivery.rider.reviews.reduce((sum, review) => sum + review.rating, 0) / order.delivery.rider.reviews.length).toFixed(1)) : 0, reviewCount: order.delivery.rider.reviews.length } : null }))
  });
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "RESTAURANT") return NextResponse.json({ error: "Not authorised." }, { status: 401 });
  try {
    const body = await request.json();
    const name = String(body.name || "").trim();
    const categoryName = String(body.category || "Other").trim().slice(0, 50) || "Other";
    const description = String(body.description || "").trim();
    const imageUrl = String(body.imageUrl || "");
    if (imageUrl && (!/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(imageUrl) || imageUrl.length > 1_000_000)) {
      return NextResponse.json({ error: "Food photo must be a compressed image under 750KB." }, { status: 400 });
    }
    const price = Number(body.price);
    if (name.length < 2 || !Number.isFinite(price) || price <= 0 || price > 10000000) return NextResponse.json({ error: "Enter a meal name and a valid price." }, { status: 400 });
    const restaurant = await prisma.restaurant.findFirst({ where: { ownerId: session.userId, status: "ACTIVE" }, select: { id: true } });
    if (!restaurant) return NextResponse.json({ error: "Your restaurant must be approved before you can manage its menu." }, { status: 403 });
    const slug = categoryName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "other";
    const category = await prisma.foodCategory.upsert({ where: { slug }, update: { name: categoryName }, create: { name: categoryName, slug } });
    const item = await prisma.menuItem.create({ data: { restaurantId: restaurant.id, categoryId: category.id, name, description: description || null, imageUrl: imageUrl || null, priceKobo: Math.round(price * 100) }, include: { category: true } });
    return NextResponse.json({ item: { id: item.id, name: item.name, description: item.description, category: item.category?.name || "Other", price: item.priceKobo / 100, image: item.imageUrl, available: item.isAvailable } }, { status: 201 });
  } catch (error) {
    console.error("Restaurant menu create failed", error);
    return NextResponse.json({ error: "Unable to save this menu item." }, { status: 500 });
  }
}
