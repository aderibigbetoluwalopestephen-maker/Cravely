import { NextRequest, NextResponse } from "next/server";
import { createSessionToken, SESSION_COOKIE, type AppRole } from "@/lib/auth";

const DEMO_ACCOUNTS: Record<string, { password: string; role: AppRole }> = {
  admin: { password: "admin", role: "ADMIN" },
  user123: { password: "users", role: "CUSTOMER" },
  restaurant1: { password: "restaurant", role: "RESTAURANT" },
  restaurant: { password: "restaurant", role: "RESTAURANT" }
};

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const username = String(body.username || "").trim().toLowerCase();
    const password = String(body.password || "");
    const account = DEMO_ACCOUNTS[username];

    if (!account || account.password !== password) {
      return NextResponse.json({ error: "Incorrect username or password." }, { status: 401 });
    }

    const expiresAt = Date.now() + 1000 * 60 * 60 * 12;
    const token = createSessionToken({ username, role: account.role, expiresAt });
    const response = NextResponse.json({
      success: true,
      role: account.role,
      redirectTo: account.role === "ADMIN" ? "/admin" : account.role === "RESTAURANT" ? "/restaurant" : "/customer"
    });
    response.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 12
    });
    return response;
  } catch {
    return NextResponse.json({ error: "Unable to process login." }, { status: 400 });
  }
}