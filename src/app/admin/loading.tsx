import { Spinner } from "@/components/ui";

export default function Loading() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center gap-3 text-[15px] text-muted" role="status">
      <Spinner className="h-5 w-5 text-paprika" />
      Loading…
    </div>
  );
}
