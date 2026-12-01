import Link from "next/link";
import { SignupForm } from "@/components/admin/SignupForm";

export const metadata = { title: "Set up your venue" };

export default function SignupPage() {
  return (
    <div className="min-h-dvh bg-stone px-5 py-8 md:px-8 md:py-10">
      <Link href="/" className="inline-flex items-center gap-2.5">
        <span className="grid h-[38px] w-[38px] place-items-center rounded-[11px] bg-paprika font-serif text-[19px] text-white">T</span>
        <b className="text-[19px]">TableTap</b>
      </Link>
      <div className="mx-auto mt-9 w-full max-w-[480px] rounded-[22px] border border-line bg-white p-8">
        <h1 className="font-serif text-[32px]">Set up your venue</h1>
        <p className="mt-1.5 text-[14.5px] text-ink-2">Takes about five minutes. You can add the menu after.</p>
        <SignupForm />
        <p className="mt-5 text-center text-[14px]">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-paprika">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
