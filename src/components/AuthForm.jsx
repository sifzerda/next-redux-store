"use client";
import { useActionState } from "react";
import Link from "next/link";
import { authenticate } from "@/app/auth/actions";
export default function AuthForm({ register, next }) {
  const [state, action, pending] = useActionState(authenticate, {});
  return <main className="mx-auto max-w-md p-8 space-y-5">
    <h1 className="text-3xl font-bold">{register ? "Create account" : "Sign in"}</h1>
    <form action={action} className="space-y-4">
      <input type="hidden" name="mode" value={register ? "register" : "login"} />
      <input type="hidden" name="next" value={next} />
      <label className="block">Email<input name="email" type="email" autoComplete="email" required maxLength={254} className="block w-full rounded border p-3" /></label>
      <label className="block">Password<input name="password" type="password" autoComplete={register ? "new-password" : "current-password"} required minLength={12} maxLength={128} className="block w-full rounded border p-3" /></label>
      {state.error && <p role="alert" className="text-red-500">{state.error}</p>}
      <button disabled={pending} className="w-full rounded bg-blue-600 p-3 text-white disabled:opacity-50">{pending ? "Please wait…" : register ? "Register" : "Sign in"}</button>
    </form>
    <Link className="text-blue-500" href={`${register ? "/login" : "/register"}?next=${encodeURIComponent(next)}`}>{register ? "Already registered? Sign in" : "Create an account"}</Link>
    {next === "/cart" && <Link className="block text-blue-500" href="/cart">Continue as guest</Link>}
  </main>;
}
