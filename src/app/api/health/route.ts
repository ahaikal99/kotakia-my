import { connection } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/db";

export async function GET() {
  await connection(); // sentiasa semak pada setiap request, bukan masa build
  try {
    const [row] = await db.execute<{ now: string }>(sql`select now() as now`);
    return Response.json({ status: "ok", database: "connected", time: row.now });
  } catch (error) {
    return Response.json(
      { status: "error", database: "disconnected", message: String(error) },
      { status: 503 },
    );
  }
}
