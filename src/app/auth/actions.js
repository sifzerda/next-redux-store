"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword, verifyPassword } from "@/lib/password.mjs";
import { limited } from "@/lib/security";
import { signIn, signOut } from "@/lib/auth";

const credentials = z.object({ email: z.string().trim().toLowerCase().email().max(254), password: z.string().min(12).max(128) });
const destination = form => form.get("next") === "/cart" ? "/cart" : "/account";
export async function authenticate(previous, form) {
  const parsed = credentials.safeParse({ email: form.get("email"), password: form.get("password") });
  if (!parsed.success) return { error: "Enter a valid email and a password of 12–128 characters." };
  const { email, password } = parsed.data;
  if (await limited("auth-global", "all", 120) || await limited("auth-email", email)) return { error: "Too many attempts. Try again in 15 minutes." };
  let user;
  if (form.get("mode") === "register") {
    const passwordHash = await hashPassword(password);
    try { user = await prisma.user.create({ data: { email, passwordHash } }); }
    catch (error) { if (error.code === "P2002") return { error: "Unable to register. Try signing in instead." }; throw error; }
  } else {
    user = await prisma.user.findUnique({ where: { email } });
    const dummy = "0".repeat(32) + ":" + "0".repeat(128);
    if (!await verifyPassword(password, user?.passwordHash ?? dummy) || !user) return { error: "Invalid email or password." };
  }
  await signIn(user.id);
  redirect(destination(form));
}
export async function logout() { await signOut(); redirect("/"); }
