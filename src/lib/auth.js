import { randomBytes, createHash } from "node:crypto";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

const COOKIE = "estore_session";
const TTL = 7 * 24 * 60 * 60;
const digest = token => createHash("sha256").update(token).digest("hex");
const valid = token => typeof token === "string" && /^[a-f0-9]{64}$/.test(token);

export async function currentUser(request) {
  const token = request ? request.headers.get("cookie")?.match(/(?:^|;\s*)estore_session=([a-f0-9]{64})(?:;|$)/)?.[1] : (await cookies()).get(COOKIE)?.value;
  if (!valid(token)) return null;
  const session = await prisma.session.findUnique({ where: { tokenHash: digest(token) }, select: { expiresAt: true, user: { select: { id: true, email: true, name: true, phone: true, role: true } } } });
  return session && session.expiresAt > new Date() ? session.user : null;
}

export async function signOut() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (valid(token)) await prisma.session.deleteMany({ where: { tokenHash: digest(token) } });
  jar.delete(COOKIE);
}

export async function signIn(userId) {
  await signOut();
  const token = randomBytes(32).toString("hex");
  await prisma.session.create({ data: { tokenHash: digest(token), userId, expiresAt: new Date(Date.now() + TTL * 1000) } });
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: TTL });
}
