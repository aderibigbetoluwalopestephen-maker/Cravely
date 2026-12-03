import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session || (session.role !== "CUSTOMER" && session.role !== "ADMIN")) {
    return NextResponse.json({ error: "Customer sign-in required." }, { status: 401 });
  }
  try {
    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true, fullName: true, email: true, username: true, phone: true, createdAt: true,
        addresses: { orderBy: { createdAt: "desc" }, take: 30 },
        orders: {
          orderBy: { createdAt: "desc" }, take: 50,
          include: {
            restaurant: { select: { name: true } },
            items: { select: { itemName: true, quantity: true, unitPriceKobo: true } },
            payment: { select: { status: true } },
            delivery: { include: { rider: { include: { user: { select: { fullName: true, phone: true } }, reviews: { select: { rating: true } } } } } }, riderReview: { select: { rating: true, comment: true, createdAt: true } }
          }
        }
      }
    });
    if (!user) return NextResponse.json({ error: "Customer account not found." }, { status: 404 });
    return NextResponse.json({
      profile: { id: user.id, fullName: user.fullName, email: user.email, username: user.username, phone: user.phone, createdAt: user.createdAt },
      addresses: user.addresses.map(address => ({
        id: address.id, label: address.label, recipient: address.recipient, phone: address.phone,
        addressLine: address.addressLine, area: address.area, cityName: address.cityName, state: address.state
      })),
      orders: user.orders.map(order => ({
        id: order.id, number: order.orderNumber, status: order.status, totalNaira: order.totalKobo / 100,
        createdAt: order.createdAt, restaurant: order.restaurant.name, payment: order.payment?.status || "NOT_STARTED",
        items: order.items.map(item => ({ name: item.itemName, quantity: item.quantity, unitPriceNaira: item.unitPriceKobo / 100 })),
        rider: order.delivery?.rider?.user ? { name: order.delivery.rider.user.fullName, phone: order.delivery.rider.user.phone, rating: order.delivery.rider.reviews.length ? Number((order.delivery.rider.reviews.reduce((sum, review) => sum + review.rating, 0) / order.delivery.rider.reviews.length).toFixed(1)) : 0, reviewCount: order.delivery.rider.reviews.length } : null,
        riderReview: order.riderReview ? { rating: order.riderReview.rating, comment: order.riderReview.comment, createdAt: order.riderReview.createdAt } : null
      }))
    });
  } catch (error) {
    console.error("Customer workspace load failed", error);
    return NextResponse.json({ error: "Unable to load your account details." }, { status: 500 });
  }
}
