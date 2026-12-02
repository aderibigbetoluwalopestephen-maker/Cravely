import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { hashPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function adminOnly() {
  const session = await getSession();
  return session?.role === "ADMIN" ? session : null;
}

export async function GET() {
  if (!await adminOnly()) return NextResponse.json({ error: "Administrator access required." }, { status: 401 });
  try {
    const rows = await prisma.rider.findMany({
      orderBy: { user: { createdAt: "desc" } },
      include: { user: { select: { id: true, fullName: true, email: true, phone: true, createdAt: true } }, _count: { select: { deliveries: true } } }
    });
    return NextResponse.json({ riders: rows.map(r => ({ id: r.id, userId: r.user.id, name: r.user.fullName, email: r.user.email, phone: r.user.phone, vehicleType: r.vehicleType, available: r.isAvailable, approved: r.isApproved, suspended: r.isSuspended, deliveries: r._count.deliveries, createdAt: r.user.createdAt })) });
  } catch (error) {
    console.error("Rider management load failed", error);
    return NextResponse.json({ error: "Unable to load rider records." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!await adminOnly()) return NextResponse.json({ error: "Administrator access required." }, { status: 401 });
  try {
    const body = await request.json();
    const fullName = String(body.fullName || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const username = String(body.username || "").trim().toLowerCase();
    const phone = String(body.phone || "").trim();
    const password = String(body.password || "");
    const vehicleType = String(body.vehicleType || "").trim().slice(0, 40);
    if (fullName.length < 3 || !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email) || !/^[a-z0-9_]{3,24}$/.test(username) || phone.length < 7 || password.length < 12) {
      return NextResponse.json({ error: "Enter a valid name, email, username, phone number and a password of at least 12 characters." }, { status: 400 });
    }
    const existing = await prisma.user.findFirst({ where: { OR: [{ email }, { username }, { phone }] }, select: { id: true } });
    if (existing) return NextResponse.json({ error: "An account already uses this email, username or phone number." }, { status: 409 });
    const user = await prisma.user.create({
      data: { fullName, email, username, phone, passwordHash: await hashPassword(password), role: "RIDER", riderProfile: { create: { vehicleType: vehicleType || null, isAvailable: false, isApproved: false, isSuspended: false } } },
      select: { id: true, fullName: true, email: true, username: true }
    });
    return NextResponse.json({ success: true, rider: user }, { status: 201 });
  } catch (error) {
    console.error("Admin rider creation failed", error);
    return NextResponse.json({ error: "Unable to create rider account." }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  if (!await adminOnly()) return NextResponse.json({ error: "Administrator access required." }, { status: 401 });
  try {
    const body = await request.json();
    const id = String(body.id || "");
    if (!id || (typeof body.approved !== "boolean" && typeof body.suspended !== "boolean")) return NextResponse.json({ error: "Choose a rider and an account action." }, { status: 400 });
    const existing = await prisma.rider.findUnique({ where: { id }, select: { id: true } });
    if (!existing) return NextResponse.json({ error: "Rider account not found." }, { status: 404 });
    const data: { isApproved?: boolean; isSuspended?: boolean; isAvailable?: boolean } = {};
    if (typeof body.approved === "boolean") data.isApproved = body.approved;
    if (typeof body.suspended === "boolean") data.isSuspended = body.suspended;
    if (body.suspended === true || body.approved === false) data.isAvailable = false;
    const updated = await prisma.rider.update({ where: { id }, data });
    return NextResponse.json({ success: true, rider: { id: updated.id, approved: updated.isApproved, suspended: updated.isSuspended, available: updated.isAvailable } });
  } catch (error) {
    console.error("Rider moderation failed", error);
    return NextResponse.json({ error: "Unable to update this rider account." }, { status: 500 });
  }
}
