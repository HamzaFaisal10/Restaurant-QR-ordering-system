"use client";
import { useActionState, useState } from "react";
import { signup } from "@/app/signup/actions";
import { Spinner } from "../ui";

export function SignupForm() {
  const [state, action, pending] = useActionState(signup, undefined);
  const [region, setRegion] = useState("intl");
  const f = "mt-1.5 block h-12 w-full rounded-xl border border-field px-3.5 text-[15px] outline-none focus:border-espresso";
  return (
    <form action={action}>
      <label className="mt-3.5 block text-[13px] font-semibold text-ink-2">
        Venue name
        <input name="venue" required placeholder="e.g. Chai Khana Social" className={f} />
      </label>
      <label className="mt-3.5 block text-[13px] font-semibold text-ink-2">
        Your name
        <input name="name" required autoComplete="name" className={f} />
      </label>
      <label className="mt-3.5 block text-[13px] font-semibold text-ink-2">
        Work email
        <input name="email" type="email" required autoComplete="email" placeholder="you@yourvenue.com" className={f} />
      </label>
      <label className="mt-3.5 block text-[13px] font-semibold text-ink-2">
        Password
        <input name="password" type="password" required minLength={8} autoComplete="new-password" placeholder="At least 8 characters" className={f} />
      </label>
      <div className="mt-3.5 text-[13px] font-semibold text-ink-2">Where is the venue?</div>
      <input type="hidden" name="region" value={region} />
      <div className="mt-1.5 flex gap-2">
        {[
          ["intl", "UK, US, Australia, EU"],
          ["pk", "Pakistan"],
        ].map(([k, l]) => (
          <button type="button" key={k} onClick={() => setRegion(k)} aria-pressed={region === k} className={`h-12 flex-1 rounded-xl border-[1.5px] text-[14px] font-semibold ${region === k ? "border-paprika bg-[#FDF4F5]" : "border-field"}`}>
            {l}
          </button>
        ))}
      </div>
      {state?.error && <p className="mt-3 rounded-lg bg-paprika-soft px-3 py-2 text-[13.5px] text-paprika-dark">{state.error}</p>}
      <button disabled={pending} className="mt-5 flex h-[52px] w-full items-center justify-center rounded-2xl bg-paprika text-[16px] font-semibold text-white">
        {pending ? <Spinner /> : "Create venue"}
      </button>
      <p className="mt-3 text-center text-[12.5px] text-muted">By continuing you agree to the Terms and Privacy Policy.</p>
    </form>
  );
}
