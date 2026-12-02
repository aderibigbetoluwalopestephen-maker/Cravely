import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/password";
import { createSessionToken, SESSION_COOKIE, type AppRole } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const identifier = String(body.username || body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (!identifier || !password) return NextResponse.json({ error: "Enter your username/email and password." }, { status: 400 });

    const user = await prisma.user.findFirst({ where: { OR: [{ username: identifier }, { email: identifier }] } });
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return NextResponse.json({ error: "Incorrect username/email or password." }, { status: 401 });
    }

    const role: AppRole = user.role === "RESTAURANT_OWNER" ? "RESTAURANT" : user.role;
    const redirectTo = role === "ADMIN" ? "/admin" : role === "RESTAURANT" ? "/restaurant" : role === "RIDER" ? "/rider" : "/customer";
    const token = createSessionToken({ userId: user.id, username: user.username || user.email, role, name: user.fullName, email: user.email, expiresAt: Date.now() + 1000 * 60 * 60 * 24 * 7 });
    const response = NextResponse.json({ success: true, role, redirectTo });
    response.cookies.set(SESSION_COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7 });
    return response;
  } catch (error) {
    console.error("Login failed", error);
    return NextResponse.json({ error: "Unable to sign in right now. Please try again." }, { status: 500 });
  }
}