import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { createSessionToken, SESSION_COOKIE } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const username = String(body.username || "").trim().toLowerCase();
    const password = String(body.password || "");
    const phone = String(body.phone || "").trim() || null;

    if (name.length < 2 || !/^\S+@\S+\.\S+$/.test(email) || !/^[a-z0-9_]{3,20}$/.test(username) || password.length < 8) {
      return NextResponse.json({ error: "Enter a valid name, email, username (3–20 letters/numbers) and password (at least 8 characters)." }, { status: 400 });
    }

    const existing = await prisma.user.findFirst({ where: { OR: [{ email }, { username }] }, select: { email: true, username: true } });
    if (existing) {
      return NextResponse.json({ error: existing.email === email ? "An account with this email already exists." : "This username is already taken." }, { status: 409 });
    }

    const user = await prisma.user.create({
      data: { fullName: name, email, username, phone, passwordHash: await hashPassword(password), role: "CUSTOMER" },
      select: { id: true, fullName: true, email: true, username: true, role: true }
    });

    const token = createSessionToken({
      userId: user.id, username: user.username, role: "CUSTOMER", name: user.fullName, email: user.email,
      expiresAt: Date.now() + 1000 * 60 * 60 * 24 * 7
    });
    const response = NextResponse.json({ success: true, username: user.username, role: "CUSTOMER", redirectTo: "/customer" });
    response.cookies.set(SESSION_COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7 });
    return response;
  } catch (error) {
    console.error("Customer registration failed", error);
    return NextResponse.json({ error: "Unable to create your account right now. Please try again." }, { status: 500 });
  }
}