"use client";
import { useState } from "react";
import { addStaff, removeStaff, resetPin } from "@/app/admin/actions";
import { Btn, Card, Pill, inputCls, labelCls, useAction } from "./kit";

type P = { id: string; name: string; role: string; signIn: string; last: string; kind: "account" | "pin" };
const COLORS = ["#5A4A44", "#7A3B26", "#9C5B34", "#4E3B33", "#6E3A28", "#8C5A3C", "#A8602F"];

export function Staff({ people }: { people: P[] }) {
  const a = useAction();
  const [name, setName] = useState("");
  const [role, setRole] = useState("kitchen");
  const [shown, setShown] = useState<{ who: string; pin: string } | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  return (
    <>
      <h1 className="font-serif text-[30px] md:text-[34px]">Staff &amp; PINs</h1>
      <div className="text-[14px] text-muted">Owners and managers sign in with email. Kitchen, bar and floor staff use a 4-digit PIN on the station tablet.</div>
      {shown && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] p-4">
          <span className="text-[14px]">
            New PIN for <b>{shown.who}</b>:
          </span>
          <span className="font-mono text-[26px] font-bold tracking-[.2em]">{shown.pin}</span>
          <span className="text-[13px] text-muted">Shown once. Share it in person.</span>
          <button onClick={() => setShown(null)} className="ms-auto text-[13px] font-semibold">
            Done
          </button>
        </div>
      )}
      {a.error && <p className="mt-3 rounded-xl bg-paprika-soft px-3.5 py-2.5 text-[14px] text-paprika-dark">{a.error}</p>}
      <div className="mt-5 flex flex-wrap items-start gap-3.5">
        <Card className="flex-[2_1_520px] overflow-x-auto">
          <table className="w-full border-collapse text-[14px]">
            <thead>
              <tr className="text-left text-[12px] text-muted">
                {["Name", "Role", "Sign-in", "Last active", ""].map((h) => (
                  <th key={h} className="border-b border-line px-4 py-3 whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {people.map((p, i) => (
                <tr key={p.id}>
                  <td className="border-b border-line-2 px-4 py-3 whitespace-nowrap">
                    <span className="me-2.5 inline-grid h-[34px] w-[34px] place-items-center rounded-full text-[12px] font-bold text-white align-middle" style={{ background: COLORS[i % COLORS.length] }}>
                      {p.name
                        .split(" ")
                        .map((x) => x[0])
                        .join("")
                        .slice(0, 2)}
                    </span>
                    {p.name}
                  </td>
                  <td className="border-b border-line-2 px-4 py-3">{p.role === "owner" ? <Pill tone="dark">Owner</Pill> : <Pill>{p.role[0].toUpperCase() + p.role.slice(1)}</Pill>}</td>
                  <td className={`border-b border-line-2 px-4 py-3 whitespace-nowrap ${p.kind === "pin" ? "font-mono" : ""}`}>{p.signIn}</td>
                  <td className="border-b border-line-2 px-4 py-3 whitespace-nowrap">{p.last}</td>
                  <td className="border-b border-line-2 px-4 py-3 text-right whitespace-nowrap">
                    {p.kind === "pin" &&
                      (confirm === p.id ? (
                        <span className="text-[13px]">
                          Remove?{" "}
                          <button onClick={() => a.run(() => removeStaff(p.id), () => setConfirm(null))} className="font-semibold text-paprika">
                            Yes
                          </button>{" "}
                          ·{" "}
                          <button onClick={() => setConfirm(null)} className="font-semibold">
                            No
                          </button>
                        </span>
                      ) : (
                        <>
                          <button
                            onClick={() =>
                              a.run(async () => {
                                const r = await resetPin(p.id);
                                setShown({ who: p.name, pin: r.pin });
                              })
                            }
                            className="px-1.5 font-semibold text-paprika"
                          >
                            Reset PIN
                          </button>
                          <button onClick={() => setConfirm(p.id)} className="px-1.5 font-semibold text-muted">
                            Remove
                          </button>
                        </>
                      ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <Card className="flex-[1_1_300px] p-5">
          <div className="text-[16px] font-semibold">Add a team member</div>
          <label className={`${labelCls} mt-3.5`}>
            Name
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" className={`${inputCls} mt-1.5`} />
          </label>
          <div className={`${labelCls} mt-3.5`}>Role</div>
          {[
            ["kitchen", "Kitchen", "Station screens and tickets"],
            ["bar", "Bar", "Bar screen and drink tickets"],
            ["floor", "Floor", "Table map, bills, pay-at-counter"],
          ].map(([k, t, sub]) => (
            <button key={k} onClick={() => setRole(k)} aria-pressed={role === k} className={`mt-2 flex w-full items-center gap-2.5 rounded-xl border-[1.5px] px-3 py-2.5 text-start text-[14px] ${role === k ? "border-paprika" : "border-field"}`}>
              <span className={`h-5 w-5 flex-none rounded-full border-2 ${role === k ? "border-[6px] border-paprika" : "border-[#BDB6B1]"}`} />
              <span>
                <b>{t}</b>
                <span className="block text-[12.5px] text-muted">{sub}</span>
              </span>
            </button>
          ))}
          <Btn
            kind="primary"
            className="mt-4 w-full"
            pending={a.pending}
            onClick={() =>
              a.run(async () => {
                const r = await addStaff(name, role);
                if (r && "error" in r && r.error) return r;
                if (r && "pin" in r) setShown({ who: name, pin: r.pin! });
                setName("");
              })
            }
          >
            Add team member
          </Btn>
          <p className="mt-2.5 text-[12.5px] text-muted">A 4-digit PIN is created for them and shown once.</p>
        </Card>
      </div>
    </>
  );
}
