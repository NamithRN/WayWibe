import { NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { roomMembers, rooms } from "@/db/schema";

export const dynamic = "force-dynamic";

const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function makeCode(kind: string) {
  if (kind === "tv") return String(Math.floor(1000 + Math.random() * 9000));
  let c = "";
  for (let i = 0; i < 6; i++) c += LETTERS[Math.floor(Math.random() * LETTERS.length)];
  return c;
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    clientId?: string;
    name?: string;
    kind?: string;
  };
  const clientId = String(body.clientId ?? "").slice(0, 64);
  if (!clientId) return NextResponse.json({ error: "clientId required" }, { status: 400 });
  const kind = body.kind === "tv" ? "tv" : "party";
  const name = String(body.name ?? (kind === "tv" ? "Android TV" : "Host")).slice(0, 40);
  const now = Date.now();

  // sweep abandoned rooms
  await db.execute(sql`
    delete from rooms
    where created_at < ${now - 10 * 60_000}
      and code not in (select code from room_members where last_seen > ${now - 2 * 60 * 60_000})
  `);

  for (let i = 0; i < 12; i++) {
    const code = makeCode(kind);
    const exists = await db.select({ c: rooms.code }).from(rooms).where(eq(rooms.code, code));
    if (exists.length) continue;
    await db.insert(rooms).values({
      code,
      kind,
      hostClientId: kind === "party" ? clientId : null,
      hostName: kind === "party" ? name : null,
      hostSeenAt: kind === "party" ? now : 0,
      createdAt: now,
    });
    await db.insert(roomMembers).values({
      code,
      clientId,
      name,
      role: kind === "party" ? "host" : "tv",
      lastSeen: now,
    });
    return NextResponse.json({ code, kind });
  }
  return NextResponse.json({ error: "Could not allocate a room code" }, { status: 500 });
}
