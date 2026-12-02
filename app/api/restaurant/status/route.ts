import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function PATCH(request: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "RESTAURANT") return NextResponse.json({ error: "Not authorised." }, { status: 401 });
  const body = await request.json();
  if (typeof body.isOpen !== "boolean") return NextResponse.json({ error: "Invalid availability value." }, { status: 400 });
  const restaurant = await prisma.restaurant.findFirst({ where: { ownerId: session.userId, status: "ACTIVE" }, select: { id: true } });
  if (!restaurant) return NextResponse.json({ error: "Approved restaurant not found." }, { status: 404 });
  const updated = await prisma.restaurant.update({ where: { id: restaurant.id }, data: { isOpen: body.isOpen } });
  return NextResponse.json({ success: true, isOpen: updated.isOpen });
}
