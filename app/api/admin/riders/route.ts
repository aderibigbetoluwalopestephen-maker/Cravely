import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { hashPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return NextResponse.json({ error: "Administrator access required." }, { status: 401 });
  try {
    const body = await request.json();
    const fullName = String(body.fullName || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const username = String(body.username || "").trim().toLowerCase();
    const phone = String(body.phone || "").trim();
    const password = String(body.password || "");
    const vehicleType = String(body.vehicleType || "").trim().slice(0, 40);
    if (fullName.length < 3 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^[a-z0-9_]{3,24}$/.test(username) || phone.length < 7 || password.length < 12) {
      return NextResponse.json({ error: "Enter a valid name, email, username, phone number and a password of at least 12 characters." }, { status: 400 });
    }
    const existing = await prisma.user.findFirst({ where: { OR: [{ email }, { username }, { phone }] }, select: { id: true } });
    if (existing) return NextResponse.json({ error: "An account already uses this email, username or phone number." }, { status: 409 });
    const user = await prisma.user.create({
      data: {
        fullName, email, username, phone, passwordHash: await hashPassword(password), role: "RIDER",
        riderProfile: { create: { vehicleType: vehicleType || null, isAvailable: false } }
      },
      select: { id: true, fullName: true, email: true, username: true }
    });
    return NextResponse.json({ success: true, rider: user }, { status: 201 });
  } catch (error) {
    console.error("Admin rider creation failed", error);
    return NextResponse.json({ error: "Unable to create rider account." }, { status: 500 });
  }
}
