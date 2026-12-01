import Link from "next/link";
import { LoginForm } from "@/components/admin/LoginForms";
import { PendingButton } from "@/components/PendingButton";
import { quickLogin } from "./actions";

export const metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <div className="min-h-dvh bg-stone px-5 py-8 md:px-8 md:py-10">
      <Link href="/" className="inline-flex items-center gap-2.5">
        <span className="grid h-[38px] w-[38px] place-items-center rounded-[11px] bg-paprika font-serif text-[19px] text-white">T</span>
        <b className="text-[19px]">TableTap</b>
      </Link>
      <div className="mx-auto mt-9 flex max-w-[1000px] flex-wrap justify-center gap-6">
        <div className="w-full max-w-[460px] rounded-[22px] border border-line bg-white p-8">
          <h1 className="font-serif text-[32px]">Log in</h1>
          <p className="mt-1.5 text-[14.5px] text-ink-2">Owners and managers</p>
          <LoginForm />
          <div className="mt-6 flex items-center gap-2.5 text-[13px] text-muted">
            <span className="h-px flex-1 bg-line" />
            Quick sign-in
            <span className="h-px flex-1 bg-line" />
          </div>
          <form action={quickLogin} className="mt-3 grid grid-cols-2 gap-2.5">
            <PendingButton name="venue" value="saffron-ember" className="h-12 rounded-xl border border-field text-[14px] font-semibold">
                  Continue as owner
                </PendingButton>
            <a href="/api/station/quick?venue=saffron-ember" className="grid h-12 place-items-center rounded-xl border border-field text-[14px] font-semibold">
              Continue as kitchen
            </a>
          </form>
          <form action={quickLogin} className="mt-2.5">
            <PendingButton name="venue" value="chai-khana-social" className="h-11 w-full rounded-xl bg-stone text-[13.5px] font-semibold text-ink-2">
                  Owner of Chai Khana Social, Karachi (PKR · Urdu)
                </PendingButton>
          </form>
          <div className="mt-5 rounded-2xl bg-stone p-3.5 text-[13.5px] leading-relaxed text-ink-2">
            Kitchen, bar or floor staff? Open the <Link href="/station" className="font-semibold text-paprika">station screen</Link> on the venue tablet and enter your PIN.
          </div>
        </div>
        <div className="w-full max-w-[460px] rounded-[22px] border border-line bg-white p-8">
          <h2 className="font-serif text-[32px]">New venue?</h2>
          <p className="mt-1.5 text-[14.5px] text-ink-2">Set up takes about five minutes.</p>
          <ul className="mt-5 space-y-3 text-[14.5px] text-ink-2">
            <li>1. Add your menu by hand or import a CSV.</li>
            <li>2. Print a QR card for every table.</li>
            <li>3. Open the kitchen screen on any tablet.</li>
          </ul>
          <Link href="/signup" className="mt-6 flex h-[52px] items-center justify-center rounded-2xl bg-paprika text-[16px] font-semibold text-white">
            Set up your venue
          </Link>
        </div>
      </div>
    </div>
  );
}
