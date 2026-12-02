import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";

export const runtime = "nodejs";

const ADMIN_EMAIL = "aderibigbetoluwalopestephen@gmail.com";

function secretMatches(provided: string, expected: string) {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: NextRequest) {
  try {
    const expectedSecret = process.env.CRAVELY_ADMIN_SETUP_SECRET;
    if (!expectedSecret || expectedSecret.length < 32) {
      return NextResponse.json({ error: "Admin setup is not configured. Set CRAVELY_ADMIN_SETUP_SECRET in Vercel first." }, { status: 503 });
    }

    const body = await request.json();
    const setupSecret = String(body.setupSecret || "");
    if (!secretMatches(setupSecret, expectedSecret)) {
      return NextResponse.json({ error: "Invalid setup key." }, { status: 403 });
    }

    const existingAdmin = await prisma.user.findFirst({ where: { role: "ADMIN" }, select: { id: true } });
    if (existingAdmin) {
      return NextResponse.json({ error: "An administrator already exists. First-admin setup is permanently closed." }, { status: 409 });
    }

    const email = String(body.email || "").trim().toLowerCase();
    const fullName = String(body.fullName || "").trim();
    const username = String(body.username || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (email !== ADMIN_EMAIL) return NextResponse.json({ error: "This setup is restricted to the designated Super Admin email." }, { status: 403 });
    if (fullName.length < 2 || username.length < 3 || !/^[a-z0-9_]+$/.test(username)) {
      return NextResponse.json({ error: "Enter a full name and a username with at least 3 letters, numbers or underscores." }, { status: 400 });
    }
    if (password.length < 12) return NextResponse.json({ error: "Use a password with at least 12 characters." }, { status: 400 });

    const existingUser = await prisma.user.findFirst({ where: { OR: [{ email }, { username }] }, select: { id: true } });
    if (existingUser) return NextResponse.json({ error: "An account already uses this email or username. Contact support to resolve it." }, { status: 409 });

    const user = await prisma.user.create({
      data: { fullName, email: ADMIN_EMAIL, username, passwordHash: await hashPassword(password), role: "ADMIN" },
      select: { id: true, email: true, username: true }
    });

    return NextResponse.json({ success: true, message: "Super Admin account created. You can now sign in.", user });
  } catch (error) {
    console.error("Super Admin bootstrap failed", error);
    return NextResponse.json({ error: "Unable to create the administrator account right now." }, { status: 500 });
  }
}
