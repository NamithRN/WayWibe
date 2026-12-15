import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import {
  createSession,
  destroySession,
  getUser,
  hashPassword,
  verifyPassword,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ user: await getUser() });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const action = String(body.action ?? "");

  if (action === "logout") {
    await destroySession();
    return NextResponse.json({ ok: true });
  }

  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });
  }
  if (password.length < 6) {
    return NextResponse.json({ error: "Password must be at least 6 characters" }, { status: 400 });
  }

  if (action === "signup") {
    const name = String(body.name ?? "").trim().slice(0, 40) || email.split("@")[0];
    const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
    if (existing.length) {
      return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 });
    }
    const [u] = await db
      .insert(users)
      .values({ name, email, passwordHash: hashPassword(password) })
      .returning({ id: users.id, name: users.name, email: users.email });
    await createSession(u.id);
    return NextResponse.json({ user: u });
  }

  if (action === "login") {
    const [u] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (!u || !verifyPassword(password, u.passwordHash)) {
      return NextResponse.json({ error: "Incorrect email or password" }, { status: 401 });
    }
    await createSession(u.id);
    return NextResponse.json({ user: { id: u.id, name: u.name, email: u.email } });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
