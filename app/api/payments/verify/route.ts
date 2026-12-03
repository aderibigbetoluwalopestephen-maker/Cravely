import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
export const runtime = "nodejs";
export async function GET(request: NextRequest) {
  const reference = request.nextUrl.searchParams.get("reference");
  const secret = process.env.PAYSTACK_SECRET_KEY;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin;
  if (!reference || !secret) return NextResponse.redirect(new URL("/checkout?payment=failed", appUrl));
  try {
    const payment = await prisma.payment.findUnique({ where: { reference }, include: { order: true } });
    if (!payment) return NextResponse.redirect(new URL("/checkout?payment=failed", appUrl));
    if (payment.status !== "SUCCESSFUL") {
      const response = await fetch("https://api.paystack.co/transaction/verify/" + encodeURIComponent(reference), { headers: { Authorization: "Bearer " + secret }, cache: "no-store" });
      const result = await response.json();
      const valid = response.ok && result.status && result.data?.status === "success" && result.data?.reference === reference && Number(result.data?.amount) === payment.amountKobo;
      if (!valid) {
        const delivery = await prisma.delivery.findUnique({ where: { orderId: payment.orderId }, select: { riderId: true } });
        await prisma.$transaction([
          prisma.payment.update({ where: { reference }, data: { status: "FAILED" } }),
          prisma.order.update({ where: { id: payment.orderId }, data: { status: "CANCELLED" } }),
          prisma.delivery.update({ where: { orderId: payment.orderId }, data: { riderId: null, reservationExpiresAt: null } }),
          ...(delivery?.riderId ? [prisma.rider.update({ where: { id: delivery.riderId }, data: { isAvailable: true } })] : [])
        ]);
        return NextResponse.redirect(new URL("/checkout?payment=failed", appUrl));
      }
      await prisma.$transaction([
        prisma.payment.update({ where: { reference }, data: { status: "SUCCESSFUL", paidAt: new Date() } }),
        prisma.order.update({ where: { id: payment.orderId }, data: { status: "PENDING" } }),
        prisma.delivery.update({ where: { orderId: payment.orderId }, data: { reservationExpiresAt: null } })
      ]);
    }
    return NextResponse.redirect(new URL("/checkout?payment=success&order=" + encodeURIComponent(payment.order.orderNumber), appUrl));
  } catch (error) { console.error("Paystack verification failed", error); return NextResponse.redirect(new URL("/checkout?payment=failed", appUrl)); }
}