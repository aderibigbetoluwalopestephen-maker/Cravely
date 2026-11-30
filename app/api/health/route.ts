import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    name: "Cravely API",
    status: "ok",
    launchCity: "Ibadan",
    timestamp: new Date().toISOString()
  });
}