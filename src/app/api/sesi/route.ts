import { connection } from "next/server";
import { deleteSession, getSessionUser } from "@/lib/session";

// POST: pelayar melaporkan aktiviti pengguna (klik, taip, skrol). getSessionUser()
// mengemas kini last_seen_at. 401 jika sesi sudah tamat atau terbiar.
export async function POST() {
  await connection();
  const user = await getSessionUser();
  return Response.json({ ok: !!user }, { status: user ? 200 : 401, headers: { "Cache-Control": "no-store" } });
}

// DELETE: pelayar menamatkan sesi selepas had masa tanpa aktiviti
export async function DELETE() {
  await connection();
  await deleteSession();
  return new Response(null, { status: 204 });
}
