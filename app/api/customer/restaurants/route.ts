import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const restaurants = await prisma.restaurant.findMany({
      where: { status: "ACTIVE", isOpen: true, city: { slug: "ibadan", isActive: true } },
      orderBy: { createdAt: "desc" },
      include: {
        menuItems: {
          where: { isAvailable: true },
          include: { category: true },
          orderBy: { createdAt: "desc" }
        }
      }
    });
    return NextResponse.json({
      restaurants: restaurants.map(restaurant => ({
        id: restaurant.id,
        slug: restaurant.slug,
        name: restaurant.name,
        description: restaurant.description,
        address: restaurant.address,
        image: restaurant.imageUrl,
        fee: restaurant.deliveryFeeKobo / 100,
        menu: restaurant.menuItems.map(item => ({
          id: item.id,
          name: item.name,
          description: item.description,
          category: item.category?.name || "Other",
          price: item.priceKobo / 100,
          image: item.imageUrl || restaurant.imageUrl
        }))
      }))
    });
  } catch (error) {
    console.error("Customer restaurant listing failed", error);
    return NextResponse.json({ error: "Unable to load restaurants right now." }, { status: 500 });
  }
}
