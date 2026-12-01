"use client";
import { useEffect, useState } from "react";
import { formatMoney } from "@/lib/util";

export function Money({ v, c, className }: { v: number; c: string; className?: string }) {
  return <span className={className}>{formatMoney(v, c)}</span>;
}

/** Photo with a tasteful colour tile fallback when no image is set. */
export function FoodPhoto({
  src,
  color,
  alt,
  className = "",
  rounded = "rounded-xl",
}: {
  src?: string | null;
  color: string;
  alt: string;
  className?: string;
  rounded?: string;
}) {
  const [broken, setBroken] = useState(false);
  if (src && !broken) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} onError={() => setBroken(true)} className={`${rounded} object-cover ${className}`} loading="lazy" />;
  }
  return (
    <div
      role="img"
      aria-label={alt}
      className={`${rounded} ${className} relative overflow-hidden`}
      style={{
        backgroundColor: color,
        backgroundImage: `radial-gradient(circle at 30% 25%, rgba(255,255,255,.28), transparent 45%), radial-gradient(circle at 75% 80%, rgba(0,0,0,.22), transparent 50%)`,
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="absolute right-[12%] bottom-[12%] h-[34%] w-[34%] opacity-35" fill="none" stroke="#fff" strokeWidth="1.4">
        <path d="M4 11h16a8 8 0 0 1-16 0z" />
        <path d="M8 7c0-1.5 1-2.5 2-3M12 7c0-1.5 1-2.5 2-3" strokeLinecap="round" />
      </svg>
    </div>
  );
}

export function Spinner({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Icon({ name, className = "h-5 w-5", stroke = "currentColor" }: { name: string; className?: string; stroke?: string }) {
  const p: Record<string, React.ReactNode> = {
    back: <path d="M15 18l-6-6 6-6" />,
    close: <path d="M6 6l12 12M18 6L6 18" />,
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="M20 20l-4-4" />
      </>
    ),
    lock: (
      <>
        <rect x="5" y="11" width="14" height="10" rx="2" />
        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
      </>
    ),
    card: (
      <>
        <rect x="2" y="5" width="20" height="14" rx="2" />
        <path d="M2 10h20" />
      </>
    ),
    bag: (
      <>
        <path d="M3 9h18l-1.5 10h-15z" />
        <path d="M8 9V6a4 4 0 0 1 8 0v3" />
      </>
    ),
    cash: (
      <>
        <rect x="2" y="6" width="20" height="12" rx="2" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),
    phone: (
      <>
        <rect x="7" y="2" width="10" height="20" rx="2" />
        <path d="M11 18h2" />
      </>
    ),
    bell: (
      <>
        <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
        <path d="M10 21h4" />
      </>
    ),
    receipt: (
      <>
        <path d="M6 2h12v20l-3-2-3 2-3-2-3 2z" />
        <path d="M9 7h6M9 11h6" />
      </>
    ),
    check: <path d="M5 12l5 5 9-10" />,
    clock: (
      <>
        <circle cx="12" cy="13" r="8" />
        <path d="M12 9v4l3 2M9 2h6" />
      </>
    ),
    shield: <path d="M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z" />,
    pin: (
      <>
        <path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z" />
        <circle cx="12" cy="9" r="2.5" />
      </>
    ),
    wifi: (
      <>
        <path d="M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0" />
        <circle cx="12" cy="19" r="1" />
      </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    minus: <path d="M5 12h14" />,
    star: <path d="M12 3l2.6 5.6 6 .7-4.4 4.1 1.2 6L12 16.5 6.6 19.4l1.2-6L3.4 9.3l6-.7z" />,
    globe: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
      </>
    ),
    flame: <path d="M12 3c2 3 5 5 5 9a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-8z" />,
    print: <path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M6 14h12v7H6z" />,
    sound: (
      <>
        <path d="M4 9v6h4l5 4V5L8 9z" />
        <path d="M16 9a4 4 0 0 1 0 6" />
      </>
    ),
    mute: (
      <>
        <path d="M4 9v6h4l5 4V5L8 9z" />
        <path d="M17 9l4 6M21 9l-4 6" />
      </>
    ),
    grid: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="2" />
        <rect x="14" y="3" width="7" height="7" rx="2" />
        <rect x="3" y="14" width="7" height="7" rx="2" />
        <rect x="14" y="14" width="7" height="7" rx="2" />
      </>
    ),
    glass: <path d="M5 4h14l-6 8v6h3v2H8v-2h3v-6z" />,
    bowl: <path d="M4 11h16a8 8 0 0 1-16 0zM8 7c0-2 1-3 2-3M12 7c0-2 1-3 2-3" />,
    logout: <path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" />,
    refresh: <path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" />,
    drag: (
      <>
        <circle cx="9" cy="6" r="1" />
        <circle cx="15" cy="6" r="1" />
        <circle cx="9" cy="12" r="1" />
        <circle cx="15" cy="12" r="1" />
        <circle cx="9" cy="18" r="1" />
        <circle cx="15" cy="18" r="1" />
      </>
    ),
    upload: <path d="M12 16V4M7 9l5-5 5 5M4 20h16" />,
    download: <path d="M12 4v12M7 11l5 5 5-5M4 20h16" />,
    trash: <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />,
    eye: (
      <>
        <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),
    copy: (
      <>
        <rect x="9" y="9" width="12" height="12" rx="2" />
        <path d="M5 15V5a2 2 0 0 1 2-2h10" />
      </>
    ),
  };
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {p[name] ?? null}
    </svg>
  );
}

/**
 * Current time, ticking. Pass the server's render time so the first client
 * render matches the server HTML (no hydration mismatch), then it catches up.
 */
export function useNow(intervalMs = 1000, serverTime?: string) {
  const [now, setNow] = useState(() => (serverTime ? new Date(serverTime).getTime() : Date.now()));
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

/** Poll a JSON endpoint. Pauses while the tab is hidden. */
export function usePoll<T>(url: string | null, ms = 2500, initial?: T) {
  const [data, setData] = useState<T | undefined>(initial);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!url) return;
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const run = async () => {
      if (document.visibilityState === "visible") {
        try {
          const r = await fetch(url, { cache: "no-store" });
          if (r.ok) {
            const j = await r.json();
            if (!stop) {
              setData(j);
              setError(null);
            }
          } else if (!stop) setError(`HTTP ${r.status}`);
        } catch {
          if (!stop) setError("offline");
        }
      }
      if (!stop) timer = setTimeout(run, ms);
    };
    run();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [url, ms, tick]);
  return { data, error, refresh: () => setTick((x) => x + 1), setData };
}

export { mmss } from "@/lib/util";
