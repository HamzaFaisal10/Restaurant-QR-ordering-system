"use client";
import { useActionState } from "react";
import { login } from "@/app/login/actions";
import { Spinner } from "../ui";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action}>
      <label className="mt-3.5 block text-[13px] font-semibold text-ink-2">
        Email
        <input name="email" type="email" required autoComplete="email" className="mt-1.5 block h-12 w-full rounded-xl border border-field px-3.5 text-[15px] outline-none focus:border-espresso" />
      </label>
      <label className="mt-3.5 block text-[13px] font-semibold text-ink-2">
        Password
        <input name="password" type="password" required autoComplete="current-password" className="mt-1.5 block h-12 w-full rounded-xl border border-field px-3.5 text-[15px] outline-none focus:border-espresso" />
      </label>
      {state?.error && <p className="mt-3 rounded-lg bg-paprika-soft px-3 py-2 text-[13.5px] text-paprika-dark">{state.error}</p>}
      <button disabled={pending} className="mt-5 flex h-[52px] w-full items-center justify-center rounded-2xl bg-espresso text-[16px] font-semibold text-white">
        {pending ? <Spinner /> : "Log in"}
      </button>
    </form>
  );
}
