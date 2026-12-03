import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "CUSTOMER") return NextResponse.json({ error: "Customer sign-in required." }, { status: 401 });
  try {
    const expired = await prisma.delivery.findMany({ where: { riderId: { not: null }, reservationExpiresAt: { lt: new Date() }, order: { payment: { is: { status: "PENDING" } } } }, select: { id: true, riderId: true } });
    for (const row of expired) await prisma.$transaction([prisma.delivery.update({ where: { id: row.id }, data: { riderId: null, reservationExpiresAt: null } }), ...(row.riderId ? [prisma.rider.update({ where: { id: row.riderId }, data: { isAvailable: true } })] : [])]);
    const riders = await prisma.rider.findMany({ where: { isAvailable: true, isSuspended: false }, include: { user: { select: { fullName: true } }, reviews: { select: { rating: true } } }, orderBy: { user: { fullName: "asc" } } });
    return NextResponse.json({ riders: riders.map(rider => ({ id: rider.id, name: rider.user.fullName, vehicleType: rider.vehicleType, rating: rider.reviews.length ? Number((rider.reviews.reduce((sum, review) => sum + review.rating, 0) / rider.reviews.length).toFixed(1)) : 0, reviewCount: rider.reviews.length })) });
  } catch (error) { console.error("Available rider lookup failed", error); return NextResponse.json({ error: "Unable to load available riders." }, { status: 500 }); }
}