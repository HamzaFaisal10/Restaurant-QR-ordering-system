"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Icon, Spinner } from "../ui";

type V = { id: string; name: string; slug: string; stations: { id: string; name: string; kind: string; open: number }[] };

const ICON: Record<string, string> = { kitchen: "flame", bar: "glass", dessert: "bowl", floor: "grid" };

export function StationLogin({ venues }: { venues: V[] }) {
  const router = useRouter();
  const [venueId, setVenueId] = useState(venues[0]?.id);
  const venue = venues.find((v) => v.id === venueId)!;
  const [stationId, setStationId] = useState<string>(venue?.stations[0]?.id ?? "floor");
  const [pin, setPin] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const stationName = stationId === "floor" ? "Floor (table map)" : venue.stations.find((s) => s.id === stationId)?.name;

  const press = async (k: string) => {
    setErr(null);
    if (k === "clear") return setPin("");
    if (k === "enter") return submit(pin);
    if (pin.length >= 4) return;
    const next = pin + k;
    setPin(next);
    if (next.length === 4) submit(next);
  };
  const submit = async (p: string) => {
    if (p.length < 4) return setErr("Enter your 4-digit PIN");
    setBusy(true);
    const r = await fetch("/api/station/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ venueId, stationId, pin: p }) });
    const j = await r.json();
    setBusy(false);
    if (!r.ok) {
      setErr(j.error);
      setPin("");
      return;
    }
    router.push(stationId === "floor" ? "/station/floor" : "/station/kds");
  };

  return (
    <div className="flex min-h-dvh flex-wrap gap-12 bg-espresso px-8 py-10 text-white lg:flex-nowrap lg:px-[72px] lg:py-14">
      <div className="min-w-[300px] flex-1">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-paprika font-serif text-[20px]">T</span>
          <span className="text-[18px] font-semibold">TableTap Station</span>
          <a href="/" className="ms-auto text-[14px] text-[#C9C1BC] hover:text-white">
            Back to site
          </a>
        </div>
        {venues.length > 1 && (
          <div className="mt-8 inline-flex rounded-xl bg-espresso-2 p-1">
            {venues.map((v) => (
              <button
                key={v.id}
                onClick={() => {
                  setVenueId(v.id);
                  setStationId(v.stations[0]?.id ?? "floor");
                  setPin("");
                }}
                className={`rounded-lg px-4 py-2 text-[14px] font-semibold ${v.id === venueId ? "bg-white text-espresso" : "text-[#C9C1BC]"}`}
              >
                {v.name}
              </button>
            ))}
          </div>
        )}
        <h1 className="mt-8 font-serif text-[44px] leading-[1.05] lg:text-[52px]">{venue.name}</h1>
        <p className="mt-2.5 text-[19px] text-[#C9C1BC]">Choose this tablet&apos;s station</p>
        <div className="mt-7 flex max-w-[460px] flex-col gap-3">
          {[...venue.stations, { id: "floor", name: "Floor (table map)", kind: "floor", open: -1 }].map((s) => (
            <button
              key={s.id}
              onClick={() => setStationId(s.id)}
              aria-pressed={stationId === s.id}
              className={`flex items-center gap-3.5 rounded-2xl border-2 px-[18px] py-4 text-start text-[18px] font-semibold ${stationId === s.id ? "border-paprika bg-[#3A2B29]" : "border-transparent bg-[#2E2422]"}`}
            >
              <Icon name={ICON[s.kind] ?? "flame"} className="h-[26px] w-[26px]" stroke={stationId === s.id ? "#FCA5A5" : "#C9C1BC"} />
              {s.name}
              {s.open >= 0 && <span className="ms-auto text-[14px] font-medium text-[#C9C1BC]">{s.open} open {s.open === 1 ? "ticket" : "tickets"}</span>}
            </button>
          ))}
        </div>
      </div>
      <div className="mx-auto flex w-full max-w-[420px] flex-col items-center rounded-[28px] bg-espresso-2 p-9">
        <div className="text-[18px] font-semibold">Enter your staff PIN</div>
        <div className="mt-1.5 text-[14px] text-[#C9C1BC]">{stationName}</div>
        <div className="mt-6 flex gap-4" aria-label={`${pin.length} of 4 digits entered`}>
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className={`h-[22px] w-[22px] rounded-full ${i < pin.length ? "bg-white" : "border-2 border-[#7A6A63]"}`} />
          ))}
        </div>
        <div className="mt-3 h-5 text-[14px] text-[#FCA5A5]">{busy ? <Spinner className="h-4 w-4" /> : err}</div>
        <div className="mt-4 grid w-full grid-cols-3 gap-3">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9", "clear", "0", "enter"].map((k) => (
            <button
              key={k}
              onClick={() => press(k)}
              className={`h-[76px] rounded-[18px] font-mono text-[28px] font-semibold ${k === "enter" ? "bg-paprika font-sans text-[18px]" : k === "clear" ? "bg-[#33282A] font-sans text-[16px] text-[#C9C1BC]" : "bg-[#33282A]"}`}
            >
              {k === "enter" ? "Enter" : k === "clear" ? "Clear" : k}
            </button>
          ))}
        </div>
        <div className="mt-6 w-full rounded-2xl bg-[#33282A] p-4 text-[13.5px] leading-relaxed text-[#E7E2DE]">
          <b className="text-white">Trying it out?</b> Kitchen PIN <span className="font-mono">1111</span> · Bar <span className="font-mono">3333</span> · Floor{" "}
          <span className="font-mono">4444</span>
        </div>
      </div>
    </div>
  );
}
