import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
export const runtime = "nodejs";
export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "CUSTOMER") return NextResponse.json({ error: "Customer sign-in required." }, { status: 401 });
  try {
    const body = await request.json(); const orderId = String(body.orderId || ""); const rating = Number(body.rating); const comment = String(body.comment || "").trim().slice(0, 500);
    if (!orderId || !Number.isInteger(rating) || rating < 1 || rating > 5) return NextResponse.json({ error: "Choose a rating from 1 to 5 stars." }, { status: 400 });
    const order = await prisma.order.findFirst({ where: { id: orderId, customerId: session.userId, status: "DELIVERED", delivery: { is: { riderId: { not: null } } } }, select: { id: true, delivery: { select: { riderId: true } }, riderReview: { select: { id: true } } } });
    if (!order?.delivery?.riderId) return NextResponse.json({ error: "Only a completed delivery can be reviewed." }, { status: 400 });
    if (order.riderReview) return NextResponse.json({ error: "You have already reviewed this delivery." }, { status: 409 });
    await prisma.riderReview.create({ data: { orderId, riderId: order.delivery.riderId, customerId: session.userId, rating, comment: comment || null } });
    const aggregate = await prisma.riderReview.aggregate({ where: { riderId: order.delivery.riderId }, _avg: { rating: true }, _count: { rating: true } });
    return NextResponse.json({ success: true, rating: aggregate._avg.rating ? Number(aggregate._avg.rating.toFixed(1)) : 0, reviewCount: aggregate._count.rating });
  } catch (error) { console.error("Rider review submission failed", error); return NextResponse.json({ error: "Unable to submit your rider review." }, { status: 500 }); }
}