import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { createSessionToken, SESSION_COOKIE } from "@/lib/auth";

export const runtime = "nodejs";

function slugify(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const ownerName = String(body.ownerName || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const username = String(body.username || "").trim().toLowerCase();
    const phone = String(body.phone || "").trim() || null;
    const password = String(body.password || "");
    const restaurantName = String(body.restaurantName || "").trim();
    const address = String(body.address || "").trim();
    const description = String(body.description || "").trim();
    const imageUrl = String(body.imageUrl || "").trim();
    if (imageUrl && (!/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(imageUrl) || imageUrl.length > 1_300_000)) return NextResponse.json({ error: "Restaurant photo must be a valid compressed image under 1MB." }, { status: 400 });

    if (ownerName.length < 2 || !/^\S+@\S+\.\S+$/.test(email) ||
      !/^[a-z0-9_]{3,20}$/.test(username) || password.length < 8 ||
      restaurantName.length < 2 || address.length < 8) {
      return NextResponse.json({ error: "Complete all required fields. Usernames must be 3–20 letters, numbers or underscores; passwords need at least 8 characters." }, { status: 400 });
    }

    const existing = await prisma.user.findFirst({
      where: { OR: [{ email }, { username }, ...(phone ? [{ phone }] : [])] },
      select: { email: true, username: true, phone: true }
    });
    if (existing) {
      const message = existing.email === email ? "An account with this email already exists."
        : existing.username === username ? "This username is already taken."
        : "This phone number is already linked to an account.";
      return NextResponse.json({ error: message }, { status: 409 });
    }

    const baseSlug = slugify(restaurantName);
    if (!baseSlug) return NextResponse.json({ error: "Enter a valid restaurant name." }, { status: 400 });
    const slug = baseSlug + "-" + Date.now().toString(36);

    const result = await prisma.$transaction(async (tx) => {
      const city = await tx.city.upsert({
        where: { slug: "ibadan" },
        update: { name: "Ibadan", state: "Oyo", country: "Nigeria" },
        create: { name: "Ibadan", state: "Oyo", country: "Nigeria", slug: "ibadan", isActive: true }
      });
      const owner = await tx.user.create({
        data: { fullName: ownerName, email, username, phone, passwordHash: await hashPassword(password), role: "RESTAURANT_OWNER" },
        select: { id: true }
      });
      const restaurant = await tx.restaurant.create({
        data: { ownerId: owner.id, cityId: city.id, name: restaurantName, slug, address, description: description || null, imageUrl: imageUrl || null, status: "PENDING" },
        select: { id: true, ownerId: true, name: true, status: true }
      });
      return restaurant;
    });

    const token = createSessionToken({
      userId: result.ownerId,
      username,
      role: "RESTAURANT",
      name: ownerName,
      email,
      expiresAt: Date.now() + 1000 * 60 * 60 * 24 * 7
    });
    const response = NextResponse.json({ success: true, restaurant: result, redirectTo: "/partner/pending" }, { status: 201 });
    response.cookies.set(SESSION_COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7 });
    return response;
  } catch (error) {
    console.error("Restaurant partner registration failed", error);
    return NextResponse.json({ error: "We couldn't submit your restaurant application. Please try again." }, { status: 500 });
  }
}
