import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "RIDER") return NextResponse.json({ error: "Rider sign-in required." }, { status: 401 });
  try {
    const rider = await prisma.rider.findUnique({ where: { userId: session.userId } });
    if (!rider) return NextResponse.json({ error: "Your rider profile is not set up yet. Contact Cravely support." }, { status: 404 });
    if (rider.isSuspended) return NextResponse.json({ error: "Your rider account is suspended. Please contact Cravely support." }, { status: 403 });
    const expiredReservations = await prisma.delivery.findMany({ where: { riderId: rider.id, reservationExpiresAt: { lt: new Date() }, order: { payment: { is: { status: "PENDING" } } } }, select: { id: true } });
    for (const reservation of expiredReservations) {
      await prisma.$transaction([prisma.delivery.update({ where: { id: reservation.id }, data: { riderId: null, reservationExpiresAt: null } }), prisma.rider.update({ where: { id: rider.id }, data: { isAvailable: true } })]);
    }
    const [available, deliveries, reviews] = await Promise.all([
      prisma.order.findMany({
        where: {
          status: "READY_FOR_PICKUP",
          OR: [
            { payment: { is: { status: "SUCCESSFUL" } } },
            { payment: { is: { status: "PENDING", provider: "PAY_ON_DELIVERY" } } }
          ],
          AND: [{ OR: [{ delivery: { is: null } }, { delivery: { is: { riderId: null } } }] }]
        },
        include: { restaurant: { select: { name: true, address: true } }, address: true, items: true },
        orderBy: { createdAt: "asc" }, take: 30
      }),
      prisma.delivery.findMany({
        where: { riderId: rider.id },
        include: { order: { include: { restaurant: { select: { name: true, address: true } }, address: true, items: true } } },
        orderBy: { createdAt: "desc" }, take: 100
      }),
      prisma.riderReview.findMany({ where: { riderId: rider.id }, select: { rating: true } })
    ]);
    const mapOrder = (order: typeof available[number]) => ({
      id: order.id, number: order.orderNumber, status: order.status, totalNaira: order.totalKobo / 100,
      restaurant: order.restaurant.name, pickupAddress: order.restaurant.address,
      recipient: order.address.recipient, phone: order.address.phone,
      dropAddress: [order.address.addressLine, order.address.area, order.address.cityName, order.address.state].join(", "),
      items: order.items.map(item => ({ name: item.itemName, quantity: item.quantity }))
    });
    return NextResponse.json({
      rider: { id: rider.id, available: rider.isAvailable, vehicleType: rider.vehicleType, rating: reviews.length ? Number((reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(1)) : 0, reviewCount: reviews.length },
      availableJobs: available.map(mapOrder),
      deliveries: deliveries.map(delivery => ({ ...mapOrder(delivery.order), pickedUpAt: delivery.pickupTime, deliveredAt: delivery.deliveredAt }))
    });
  } catch (error) {
    console.error("Rider workspace load failed", error);
    return NextResponse.json({ error: "Unable to load rider deliveries." }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "RIDER") return NextResponse.json({ error: "Rider sign-in required." }, { status: 401 });
  try {
    const body = await request.json();
    const rider = await prisma.rider.findUnique({ where: { userId: session.userId } });
    if (!rider) return NextResponse.json({ error: "Rider profile not found." }, { status: 404 });
    if (rider.isSuspended) return NextResponse.json({ error: "Your rider account is suspended. Please contact Cravely support." }, { status: 403 });
    if (body.action === "availability") {
      if (Boolean(body.available)) {
        const activeDelivery = await prisma.delivery.findFirst({ where: { riderId: rider.id, order: { status: { notIn: ["DELIVERED", "CANCELLED"] } } }, select: { id: true } });
        if (activeDelivery) return NextResponse.json({ error: "Complete your assigned delivery before going online for another order." }, { status: 409 });
      }
      const updated = await prisma.rider.update({ where: { id: rider.id }, data: { isAvailable: Boolean(body.available) } });
      return NextResponse.json({ success: true, available: updated.isAvailable });
    }
    const orderId = String(body.orderId || "");
    const action = String(body.action || "");
    if (!orderId || !["accept", "picked_up", "delivered"].includes(action)) return NextResponse.json({ error: "Invalid delivery action." }, { status: 400 });
    if (action === "accept") {
      const order = await prisma.order.findFirst({
        where: {
          id: orderId,
          status: "READY_FOR_PICKUP",
          OR: [
            { payment: { is: { status: "SUCCESSFUL" } } },
            { payment: { is: { status: "PENDING", provider: "PAY_ON_DELIVERY" } } }
          ],
          AND: [{ OR: [{ delivery: { is: null } }, { delivery: { is: { riderId: null } } }] }]
        },
        select: { id: true }
      });
      if (!order) return NextResponse.json({ error: "This delivery has already been assigned or is no longer available." }, { status: 409 });
      await prisma.delivery.upsert({ where: { orderId }, create: { orderId, riderId: rider.id }, update: { riderId: rider.id } });
      await prisma.rider.update({ where: { id: rider.id }, data: { isAvailable: false } });
      return NextResponse.json({ success: true, message: "Delivery assigned to you." });
    }
    const delivery = await prisma.delivery.findFirst({ where: { orderId, riderId: rider.id }, include: { order: true } });
    if (!delivery) return NextResponse.json({ error: "This delivery is not assigned to you." }, { status: 404 });
    if (action === "picked_up") {
      if (delivery.order.status !== "READY_FOR_PICKUP") return NextResponse.json({ error: "The restaurant has not marked this order ready for pickup." }, { status: 409 });
      await prisma.$transaction([
        prisma.delivery.update({ where: { id: delivery.id }, data: { pickupTime: new Date(), reservationExpiresAt: null } }),
        prisma.order.update({ where: { id: orderId }, data: { status: "PICKED_UP" } })
      ]);
    } else {
      if (delivery.order.status !== "PICKED_UP") return NextResponse.json({ error: "Mark the order as picked up before completing delivery." }, { status: 409 });
      await prisma.$transaction([
        prisma.delivery.update({ where: { id: delivery.id }, data: { deliveredAt: new Date() } }),
        prisma.order.update({ where: { id: orderId }, data: { status: "DELIVERED" } }),
        prisma.rider.update({ where: { id: rider.id }, data: { isAvailable: true } })
      ]);
    }
    return NextResponse.json({ success: true, message: action === "delivered" ? "Delivery completed." : "Order marked as picked up." });
  } catch (error) {
    console.error("Rider delivery update failed", error);
    return NextResponse.json({ error: "Unable to update this delivery." }, { status: 500 });
  }
}
