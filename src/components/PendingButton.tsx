"use client";
import { useFormStatus } from "react-dom";
import { Spinner } from "./ui";

/** Submit button that shows a spinner while its form's server action runs. */
export function PendingButton({
  name,
  value,
  className = "",
  children,
}: {
  name?: string;
  value?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const { pending, data } = useFormStatus();
  const mine = pending && (!name || data?.get(name) === value);
  return (
    <button
      name={name}
      value={value}
      disabled={pending}
      aria-busy={mine}
      className={`inline-flex items-center justify-center gap-2 disabled:cursor-wait ${pending && !mine ? "opacity-60" : ""} ${className}`}
    >
      {mine && <Spinner className="h-4 w-4" />}
      {children}
    </button>
  );
}
