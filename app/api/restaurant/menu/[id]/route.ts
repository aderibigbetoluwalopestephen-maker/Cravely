import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: Context) {
  const session = await getSession();
  if (!session || session.role !== "RESTAURANT") return NextResponse.json({ error: "Not authorised." }, { status: 401 });
  const { id } = await context.params;
  const body = await request.json();
  if (typeof body.available !== "boolean") return NextResponse.json({ error: "Availability must be true or false." }, { status: 400 });
  const owned = await prisma.menuItem.findFirst({ where: { id, restaurant: { ownerId: session.userId, status: "ACTIVE" } }, select: { id: true } });
  if (!owned) return NextResponse.json({ error: "Menu item not found." }, { status: 404 });
  const item = await prisma.menuItem.update({ where: { id }, data: { isAvailable: body.available } });
  return NextResponse.json({ success: true, available: item.isAvailable });
}

export async function DELETE(_request: NextRequest, context: Context) {
  const session = await getSession();
  if (!session || session.role !== "RESTAURANT") return NextResponse.json({ error: "Not authorised." }, { status: 401 });
  const { id } = await context.params;
  const owned = await prisma.menuItem.findFirst({ where: { id, restaurant: { ownerId: session.userId, status: "ACTIVE" } }, select: { id: true } });
  if (!owned) return NextResponse.json({ error: "Menu item not found." }, { status: 404 });
  const usedInOrders = await prisma.orderItem.count({ where: { menuItemId: id } });
  if (usedInOrders > 0) {
    await prisma.menuItem.update({ where: { id }, data: { isAvailable: false } });
    return NextResponse.json({ success: true, archived: true });
  }
  await prisma.menuItem.delete({ where: { id } });
  return NextResponse.json({ success: true, archived: false });
}
