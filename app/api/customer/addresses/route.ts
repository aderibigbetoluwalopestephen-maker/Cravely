import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function customerSession() {
  const session = await getSession();
  return session && session.role === "CUSTOMER" ? session : null;
}

function addressInput(body: Record<string, unknown>) {
  return {
    label: String(body.label || "Delivery").trim().slice(0, 40),
    recipient: String(body.recipient || "").trim(),
    phone: String(body.phone || "").trim(),
    addressLine: String(body.addressLine || "").trim(),
    area: String(body.area || "").trim(),
    cityName: String(body.cityName || "Ibadan").trim(),
    state: String(body.state || "Oyo").trim()
  };
}

function validAddress(data: ReturnType<typeof addressInput>) {
  return data.recipient.length >= 2 && /^[+0-9()\-\s]{7,20}$/.test(data.phone) &&
    data.addressLine.length >= 5 && data.area.length >= 2 &&
    data.cityName.length >= 2 && data.state.length >= 2;
}

export async function POST(request: NextRequest) {
  const session = await customerSession();
  if (!session) return NextResponse.json({ error: "Customer sign-in required." }, { status: 401 });
  try {
    const data = addressInput(await request.json());
    if (!validAddress(data)) return NextResponse.json({ error: "Complete all address fields and enter a valid phone number." }, { status: 400 });
    const address = await prisma.address.create({ data: { ...data, userId: session.userId } });
    return NextResponse.json({ success: true, address: { id: address.id, ...data } }, { status: 201 });
  } catch (error) {
    console.error("Customer address creation failed", error);
    return NextResponse.json({ error: "Unable to save this address right now." }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const session = await customerSession();
  if (!session) return NextResponse.json({ error: "Customer sign-in required." }, { status: 401 });
  try {
    const body = await request.json();
    const id = String(body.id || "");
    const data = addressInput(body);
    if (!id) return NextResponse.json({ error: "Address reference is missing." }, { status: 400 });
    if (!validAddress(data)) return NextResponse.json({ error: "Complete all address fields and enter a valid phone number." }, { status: 400 });
    const result = await prisma.address.updateMany({ where: { id, userId: session.userId }, data });
    if (!result.count) return NextResponse.json({ error: "Address not found." }, { status: 404 });
    return NextResponse.json({ success: true, address: { id, ...data } });
  } catch (error) {
    console.error("Customer address update failed", error);
    return NextResponse.json({ error: "Unable to update this address right now." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const session = await customerSession();
  if (!session) return NextResponse.json({ error: "Customer sign-in required." }, { status: 401 });
  try {
    const body = await request.json();
    const id = String(body.id || "");
    if (!id) return NextResponse.json({ error: "Address reference is missing." }, { status: 400 });
    const result = await prisma.address.deleteMany({ where: { id, userId: session.userId } });
    if (!result.count) return NextResponse.json({ error: "Address not found." }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Customer address deletion failed", error);
    return NextResponse.json({ error: "This address could not be deleted. It may be linked to an existing order." }, { status: 409 });
  }
}
