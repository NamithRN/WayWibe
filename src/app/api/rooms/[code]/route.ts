import { NextResponse } from "next/server";
import { and, eq, gt, sql } from "drizzle-orm";
import { db } from "@/db";
import { roomMembers, rooms } from "@/db/schema";
import type { RoomSnapshot, RoomState } from "@/lib/types";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ code: string }> };

const ACTIVE = 15_000;

async function snapshot(code: string, v: number | null): Promise<RoomSnapshot | null> {
  const [room] = await db.select().from(rooms).where(eq(rooms.code, code));
  if (!room) return null;
  const now = Date.now();
  const members = await db
    .select()
    .from(roomMembers)
    .where(and(eq(roomMembers.code, code), gt(roomMembers.lastSeen, now - ACTIVE)));
  const snap: RoomSnapshot = {
    code,
    kind: room.kind === "tv" ? "tv" : "party",
    hostClientId: room.hostClientId,
    hostName: room.hostName,
    hostActive: !!room.hostClientId && now - room.hostSeenAt < ACTIVE,
    state: (room.state as RoomState | null) ?? null,
    version: room.version,
    serverNow: now,
    members: members.map((m) => ({ name: m.name, role: m.role, clientId: m.clientId })),
  };
  if (v !== null && v === room.version) {
    snap.unchanged = true;
    snap.state = null;
  }
  return snap;
}

export async function GET(req: Request, ctx: Ctx) {
  const code = (await ctx.params).code.toUpperCase();
  const sp = new URL(req.url).searchParams;
  const clientId = (sp.get("clientId") ?? "").slice(0, 64);
  const name = (sp.get("name") ?? "Listener").slice(0, 40);
  const role = sp.get("role") === "tv" ? "tv" : "guest";
  const vRaw = sp.get("v");
  const v = vRaw === null || vRaw === "" ? null : Number(vRaw);
  const now = Date.now();

  const [room] = await db.select().from(rooms).where(eq(rooms.code, code));
  if (!room) return NextResponse.json({ error: "Room not found" }, { status: 404 });

  if (clientId) {
    const isHost = room.hostClientId === clientId;
    await db
      .insert(roomMembers)
      .values({ code, clientId, name, role: isHost ? "host" : role, lastSeen: now })
      .onConflictDoUpdate({
        target: [roomMembers.code, roomMembers.clientId],
        set: { lastSeen: now, name, role: isHost ? "host" : role },
      });
    if (isHost) await db.update(rooms).set({ hostSeenAt: now }).where(eq(rooms.code, code));
  }
  const snap = await snapshot(code, v);
  if (!snap) return NextResponse.json({ error: "Room not found" }, { status: 404 });
  if (sp.get("slim") === "1") snap.state = null;
  return NextResponse.json(snap);
}

export async function POST(req: Request, ctx: Ctx) {
  const code = (await ctx.params).code.toUpperCase();
  const body = (await req.json().catch(() => ({}))) as {
    action?: string;
    clientId?: string;
    name?: string;
    state?: Omit<RoomState, "updatedAt">;
  };
  const clientId = String(body.clientId ?? "").slice(0, 64);
  const [room] = await db.select().from(rooms).where(eq(rooms.code, code));
  if (!room) return NextResponse.json({ error: "Room not found" }, { status: 404 });
  const now = Date.now();

  if (body.action === "state") {
    if (room.hostClientId !== clientId) {
      return NextResponse.json({ error: "Only the host controls playback" }, { status: 403 });
    }
    const st = body.state;
    if (!st || typeof st.playing !== "boolean") {
      return NextResponse.json({ error: "Bad state" }, { status: 400 });
    }
    const state: RoomState = {
      track: st.track ?? null,
      queue: (st.queue ?? []).slice(0, 80),
      index: Number(st.index ?? 0),
      playing: st.playing,
      position: Math.max(0, Number(st.position ?? 0)),
      updatedAt: now,
    };
    const [r] = await db
      .update(rooms)
      .set({ state, version: sql`${rooms.version} + 1`, hostSeenAt: now })
      .where(eq(rooms.code, code))
      .returning({ version: rooms.version });
    return NextResponse.json({ version: r.version });
  }

  if (body.action === "claim") {
    const hostGone = !room.hostClientId || now - room.hostSeenAt > ACTIVE;
    if (room.kind !== "tv" && !hostGone && room.hostClientId !== clientId) {
      return NextResponse.json({ error: "Someone is already hosting" }, { status: 409 });
    }
    const name = String(body.name ?? "Host").slice(0, 40);
    await db
      .update(rooms)
      .set({ hostClientId: clientId, hostName: name, hostSeenAt: now })
      .where(eq(rooms.code, code));
    await db
      .insert(roomMembers)
      .values({ code, clientId, name, role: "host", lastSeen: now })
      .onConflictDoUpdate({
        target: [roomMembers.code, roomMembers.clientId],
        set: { role: "host", name, lastSeen: now },
      });
    return NextResponse.json((await snapshot(code, null)) ?? {});
  }

  if (body.action === "leave") {
    await db
      .delete(roomMembers)
      .where(and(eq(roomMembers.code, code), eq(roomMembers.clientId, clientId)));
    if (room.hostClientId === clientId) {
      await db.update(rooms).set({ hostSeenAt: 0 }).where(eq(rooms.code, code));
    }
    return NextResponse.json({ ok: true });
  }

  if (body.action === "end") {
    if (room.hostClientId !== clientId && room.kind !== "tv") {
      return NextResponse.json({ error: "Only the host can end the room" }, { status: 403 });
    }
    await db.delete(rooms).where(eq(rooms.code, code));
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
