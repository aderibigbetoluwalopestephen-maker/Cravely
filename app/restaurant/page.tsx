import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import RestaurantWorkspace from "@/components/restaurant-workspace";

export const dynamic = "force-dynamic";

export default async function RestaurantPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "RESTAURANT" && session.role !== "ADMIN") redirect("/login");
  if (session.role === "RESTAURANT") {
    const restaurant = await prisma.restaurant.findFirst({ where: { ownerId: session.userId }, select: { status: true } });
    if (!restaurant) redirect("/partner/register");
    if (restaurant.status !== "ACTIVE") redirect("/partner/pending");
  }
  return <RestaurantWorkspace username={session.username} />;
}
