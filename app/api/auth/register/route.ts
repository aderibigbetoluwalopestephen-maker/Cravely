import { NextRequest, NextResponse } from "next/server";
import { createSessionToken, SESSION_COOKIE } from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const username = String(body.username || "").trim().toLowerCase();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (!name || !email || !/^\S+@\S+\.\S+$/.test(email) || !/^[a-z0-9_]{3,20}$/.test(username) || password.length < 6) {
      return NextResponse.json({ error: "Enter a valid name, email, username (3–20 letters/numbers) and password (at least 6 characters)." }, { status: 400 });
    }
    // Demo registration: profile persistence is browser-local until the database is connected.
    const token = createSessionToken({ username, role: "CUSTOMER", name, email, expiresAt: Date.now() + 1000 * 60 * 60 * 12 });
    const response = NextResponse.json({ success: true, username, role: "CUSTOMER", redirectTo: "/account" });
    response.cookies.set(SESSION_COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 12 });
    return response;
  } catch {
    return NextResponse.json({ error: "Unable to create your demo account." }, { status: 400 });
  }
}
