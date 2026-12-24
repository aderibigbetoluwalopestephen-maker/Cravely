import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ slug: string }> };

export async function GET(_request: Request, context: Context) {
  try {
    const { slug } = await context.params;
    const restaurant = await prisma.restaurant.findFirst({
      where: { slug, status: "ACTIVE", isOpen: true, city: { slug: "ibadan", isActive: true } },
      include: {
        city: { select: { name: true, state: true } },
        menuItems: {
          where: { isAvailable: true },
          include: { category: { select: { name: true } } },
          orderBy: { createdAt: "desc" }
        }
      }
    });

    if (!restaurant) return NextResponse.json({ error: "Restaurant not found." }, { status: 404 });

    return NextResponse.json({
      restaurant: {
        slug: restaurant.slug,
        name: restaurant.name,
        cuisine: Array.from(new Set(restaurant.menuItems.map(item => item.category?.name).filter(Boolean))).join(" · ") || "Restaurant",
        rating: "New",
        time: "30–45 min",
        fee: restaurant.deliveryFeeKobo / 100,
        image: restaurant.imageUrl || "",
        description: restaurant.description || "Freshly prepared meals, made with care.",
        menu: restaurant.menuItems.map(item => ({
          id: item.id,
          name: item.name,
          description: item.description || "",
          price: item.priceKobo / 100,
          image: item.imageUrl || "",
          category: item.category?.name || "Other"
        }))
      }
    });
  } catch (error) {
    console.error("Public restaurant menu fetch failed", error);
    return NextResponse.json({ error: "Unable to load this restaurant menu." }, { status: 500 });
  }
}
