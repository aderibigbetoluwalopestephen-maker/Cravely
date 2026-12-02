import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };
const allowed = ["ACCEPTED", "PREPARING", "READY_FOR_PICKUP", "CANCELLED"] as const;

export async function PATCH(request: NextRequest, context: Context) {
  const session = await getSession();
  if (!session || session.role !== "RESTAURANT") return NextResponse.json({ error: "Not authorised." }, { status: 401 });
  const { id } = await context.params;
  const body = await request.json();
  if (!allowed.includes(body.status)) return NextResponse.json({ error: "Invalid order status." }, { status: 400 });
  const order = await prisma.order.findFirst({ where: { id, restaurant: { ownerId: session.userId, status: "ACTIVE" } }, select: { id: true, status: true } });
  if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  if (order.status === "DELIVERED" || order.status === "CANCELLED") return NextResponse.json({ error: "This order is already closed." }, { status: 409 });
  const updated = await prisma.order.update({ where: { id }, data: { status: body.status } });
  return NextResponse.json({ success: true, status: updated.status });
}
