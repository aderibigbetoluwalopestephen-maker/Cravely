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
  const owned = await prisma.menuItem.findFirst({
    where: { id, restaurant: { ownerId: session.userId, status: "ACTIVE" } },
    select: { id: true }
  });
  if (!owned) return NextResponse.json({ error: "Menu item not found." }, { status: 404 });

  if (typeof body.available === "boolean") {
    const item = await prisma.menuItem.update({ where: { id }, data: { isAvailable: body.available } });
    return NextResponse.json({ success: true, available: item.isAvailable });
  }

  const name = String(body.name || "").trim();
  const categoryName = String(body.category || "Other").trim().slice(0, 50) || "Other";
  const description = String(body.description || "").trim();
  const imageUrl = typeof body.imageUrl === "string" ? body.imageUrl : "";
  const price = Number(body.price);
  if (name.length < 2 || !Number.isFinite(price) || price <= 0 || price > 10000000) {
    return NextResponse.json({ error: "Enter a meal name and a valid price." }, { status: 400 });
  }
  if (imageUrl && (!/^data:image\\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(imageUrl) || imageUrl.length > 1_000_000)) {
    return NextResponse.json({ error: "Food photo must be a compressed image under 750KB." }, { status: 400 });
  }
  const slug = categoryName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "other";
  const category = await prisma.foodCategory.upsert({ where: { slug }, update: { name: categoryName }, create: { name: categoryName, slug } });
  const item = await prisma.menuItem.update({
    where: { id },
    data: { name, description: description || null, categoryId: category.id, priceKobo: Math.round(price * 100), imageUrl: imageUrl || null }
  });
  return NextResponse.json({ success: true, item: { id: item.id, name: item.name, image: item.imageUrl } });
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
