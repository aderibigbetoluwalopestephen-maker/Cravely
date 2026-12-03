import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

const transitions: Record<string, readonly string[]> = {
  PENDING: ["ACCEPTED", "CANCELLED"],
  ACCEPTED: ["PREPARING", "CANCELLED"],
  PREPARING: ["READY_FOR_PICKUP", "CANCELLED"],
};

export async function PATCH(request: NextRequest, context: Context) {
  const session = await getSession();
  if (!session || session.role !== "RESTAURANT") {
    return NextResponse.json({ error: "Not authorised." }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await request.json();
  const nextStatus = body.status;

  if (typeof nextStatus !== "string" || !Object.values(transitions).some((values) => values.includes(nextStatus))) {
    return NextResponse.json({ error: "Invalid order status." }, { status: 400 });
  }

  const order = await prisma.order.findFirst({
    where: { id, restaurant: { ownerId: session.userId, status: "ACTIVE" } },
    select: { id: true, status: true },
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  const nextSteps = transitions[order.status] || [];
  if (!nextSteps.includes(nextStatus)) {
    return NextResponse.json(
      { error: `An order in ${order.status.replaceAll("_", " ")} cannot be moved to ${nextStatus.replaceAll("_", " ")}.` },
      { status: 409 },
    );
  }

  const result = await prisma.order.updateMany({
    where: { id, status: order.status },
    data: { status: nextStatus },
  });

  if (result.count !== 1) {
    return NextResponse.json({ error: "This order was updated elsewhere. Refresh and try again." }, { status: 409 });
  }

  return NextResponse.json({ success: true, status: nextStatus });
}
