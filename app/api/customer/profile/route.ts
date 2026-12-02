import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(request: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "CUSTOMER") {
    return NextResponse.json({ error: "Customer sign-in required." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const fullName = String(body.fullName || "").trim();
    const username = String(body.username || "").trim().toLowerCase();
    const phone = String(body.phone || "").trim() || null;

    if (fullName.length < 2 || !/^[a-z0-9_]{3,20}$/.test(username)) {
      return NextResponse.json({ error: "Enter a name and a username containing 3–20 letters, numbers or underscores." }, { status: 400 });
    }
    if (phone && !/^[+0-9()\-\s]{7,20}$/.test(phone)) {
      return NextResponse.json({ error: "Enter a valid phone number." }, { status: 400 });
    }

    const duplicate = await prisma.user.findFirst({
      where: { id: { not: session.userId }, OR: [{ username }, ...(phone ? [{ phone }] : [])] },
      select: { username: true, phone: true }
    });
    if (duplicate) {
      return NextResponse.json({ error: duplicate.username === username ? "That username is already in use." : "That phone number is already linked to another account." }, { status: 409 });
    }

    const user = await prisma.user.update({
      where: { id: session.userId },
      data: { fullName, username, phone },
      select: { fullName: true, username: true, phone: true }
    });
    return NextResponse.json({ success: true, profile: user });
  } catch (error) {
    console.error("Customer profile update failed", error);
    return NextResponse.json({ error: "Unable to update your profile right now. Please try again." }, { status: 500 });
  }
}
