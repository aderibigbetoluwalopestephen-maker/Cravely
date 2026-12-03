import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function requireAdmin() {
  const session = await getSession();
  return session?.role === "ADMIN" ? session : null;
}

export async function GET() {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Administrator access required." }, { status: 401 });

  try {
    const [users, customers, restaurants, pendingRestaurants, riders, orders, payments, revenue, recentOrders, restaurantRows, customerRows, riderRows, paymentRows] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: "CUSTOMER" } }),
      prisma.restaurant.count(),
      prisma.restaurant.count({ where: { status: "PENDING" } }),
      prisma.rider.count(),
      prisma.order.count(),
      prisma.payment.count(),
      prisma.payment.aggregate({ where: { status: "SUCCESSFUL" }, _sum: { amountKobo: true } }),
      prisma.order.findMany({ take: 12, orderBy: { createdAt: "desc" }, include: { customer: { select: { fullName: true, email: true } }, restaurant: { select: { name: true } }, payment: { select: { status: true } }, delivery: { include: { rider: { include: { user: { select: { fullName: true } } } } } } } }),
      prisma.restaurant.findMany({ take: 50, orderBy: { createdAt: "desc" }, include: { owner: { select: { fullName: true, email: true, phone: true } }, _count: { select: { orders: true, menuItems: true } } } }),
      prisma.user.findMany({ where: { role: "CUSTOMER" }, take: 50, orderBy: { createdAt: "desc" }, select: { id: true, fullName: true, email: true, phone: true, createdAt: true, _count: { select: { orders: true } } } }),
      prisma.rider.findMany({ take: 50, orderBy: { user: { createdAt: "desc" } }, include: { user: { select: { id: true, fullName: true, email: true, phone: true, createdAt: true } }, _count: { select: { deliveries: true } } } }),
      prisma.payment.findMany({ take: 50, orderBy: { createdAt: "desc" }, include: { order: { select: { orderNumber: true, customer: { select: { fullName: true } } } } } })
    ]);

    return NextResponse.json({
      stats: { users, customers, restaurants, pendingRestaurants, riders, orders, payments, revenueNaira: (revenue._sum.amountKobo || 0) / 100 },
      restaurants: restaurantRows.map(r => ({ id: r.id, name: r.name, address: r.address, image: r.imageUrl, status: r.status, isOpen: r.isOpen, owner: r.owner.fullName, email: r.owner.email, phone: r.owner.phone, orders: r._count.orders, menuItems: r._count.menuItems, createdAt: r.createdAt })),
      customers: customerRows.map(u => ({ ...u, orders: u._count.orders })),
      riders: riderRows.map(r => ({ id: r.id, userId: r.user.id, name: r.user.fullName, email: r.user.email, phone: r.user.phone, available: r.isAvailable, deliveries: r._count.deliveries, createdAt: r.user.createdAt })),
      orders: recentOrders.map(o => ({ id: o.id, number: o.orderNumber, status: o.status, totalNaira: o.totalKobo / 100, createdAt: o.createdAt, customer: o.customer.fullName, customerEmail: o.customer.email, restaurant: o.restaurant.name, payment: o.payment?.status || "NOT_STARTED", rider: o.delivery?.rider?.user.fullName || null })),
      payments: paymentRows.map(p => ({ id: p.id, reference: p.reference, provider: p.provider, amountNaira: p.amountKobo / 100, status: p.status, orderNumber: p.order.orderNumber, customer: p.order.customer.fullName, createdAt: p.createdAt }))
    });
  } catch (error) {
    console.error("Admin workspace load failed", error);
    const code = typeof error === "object" && error !== null && "code" in error
      ? String((error as { code?: unknown }).code)
      : "";
    let message = "The admin database request failed. Check the database connection and Prisma schema.";
    if (code === "P1000") message = "Database login failed. The DATABASE_URL credentials are incorrect.";
    else if (code === "P1001" || code === "P1002") message = "Cravely cannot reach the database. Check the DATABASE_URL host, port, and database availability.";
    else if (code === "P2021") message = "The Cravely database tables are missing. Apply the latest Prisma schema to the production database.";
    else if (code === "P2022") message = "The Cravely database is out of date. Apply the latest Prisma schema to the production database.";
    else if (!process.env.DATABASE_URL) message = "DATABASE_URL is not configured for this deployment. Add the PostgreSQL connection string to the hosting environment.";
    return NextResponse.json({ error: message, code: code || "ADMIN_DATABASE_ERROR" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Administrator access required." }, { status: 401 });

  try {
    const body = await request.json();
    const restaurantId = String(body.restaurantId || "");
    const status = String(body.status || "");
    if (!restaurantId || !["ACTIVE", "SUSPENDED", "PENDING"].includes(status)) {
      return NextResponse.json({ error: "Choose a valid restaurant and status." }, { status: 400 });
    }
    const updated = await prisma.restaurant.update({
      where: { id: restaurantId },
      data: { status: status as "ACTIVE" | "SUSPENDED" | "PENDING" }
    });
    return NextResponse.json({ success: true, restaurant: { id: updated.id, status: updated.status } });
  } catch (error) {
    console.error("Admin restaurant moderation failed", error);
    return NextResponse.json({ error: "Unable to update this restaurant." }, { status: 500 });
  }
}
