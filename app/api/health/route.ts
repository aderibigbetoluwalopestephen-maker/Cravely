import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  let database: "connected" | "not_configured" | "unreachable" = "unreachable";

  if (!process.env.DATABASE_URL) {
    database = "not_configured";
  } else {
    try {
      await prisma.$queryRaw`SELECT 1`;
      database = "connected";
    } catch {
      database = "unreachable";
    }
  }

  return NextResponse.json(
    {
      name: "Cravely API",
      status: "ok",
      database,
      launchCity: "Ibadan",
      timestamp: new Date().toISOString()
    },
    { status: database === "connected" ? 200 : 503 }
  );
}
