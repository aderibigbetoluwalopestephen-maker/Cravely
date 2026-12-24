import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    // Feature real meals recently posted by active, open restaurants in Ibadan.
    const meals = await prisma.menuItem.findMany({
      where: {
        isAvailable: true,
        imageUrl: { not: null },
        restaurant: {
          status: "ACTIVE",
          isOpen: true,
          city: { slug: "ibadan", isActive: true }
        }
      },
      orderBy: { createdAt: "desc" },
      take: 6,
      include: {
        restaurant: { select: { slug: true, name: true, deliveryFeeKobo: true } }
      }
    });

    return NextResponse.json({
      meals: meals.map(item => ({
        id: item.id,
        name: item.name,
        price: item.priceKobo / 100,
        image: item.imageUrl || "",
        restaurantSlug: item.restaurant.slug,
        restaurantName: item.restaurant.name,
        deliveryFee: item.restaurant.deliveryFeeKobo / 100
      }))
    });
  } catch (error) {
    console.error("Popular meal listing failed", error);
    return NextResponse.json({ error: "Unable to load popular meals right now." }, { status: 500 });
  }
}
