"use client";
import Link from "next/link";
import Papa from "papaparse";
import { useMemo, useState } from "react";
import { importCsv, type CsvRow } from "@/app/admin/actions";
import { formatMoney } from "@/lib/util";
import { Icon } from "../ui";
import { Btn, Card, Pill, inputCls, useAction } from "./kit";

const FIELDS: { key: keyof CsvRow; label: string; guess: string[] }[] = [
  { key: "name", label: "Item name", guess: ["name", "item", "dish", "title"] },
  { key: "category", label: "Category", guess: ["category", "section", "group", "menu"] },
  { key: "price", label: "Price", guess: ["price", "cost", "amount"] },
  { key: "description", label: "Description", guess: ["description", "desc", "blurb", "details"] },
  { key: "tags", label: "Dietary tags", guess: ["tags", "dietary", "diet"] },
  { key: "station", label: "Station", guess: ["station", "kitchen", "route"] },
  { key: "photo", label: "Photo URL", guess: ["photo", "image", "img", "picture"] },
];

export function CsvImport({ currency, existing, categories }: { currency: string; existing: string[]; categories: string[] }) {
  const [file, setFile] = useState<{ name: string; headers: string[]; rows: Record<string, string>[] } | null>(null);
  const [map, setMap] = useState<Record<string, string>>({});
  const [update, setUpdate] = useState(true);
  const [result, setResult] = useState<{ created: number; updated: number; newCats: number } | null>(null);
  const [fix, setFix] = useState<Record<number, string>>({});
  const a = useAction();
  const known = useMemo(() => new Set(existing.map((x) => x.toLowerCase())), [existing]);
  const knownCats = useMemo(() => new Set(categories.map((x) => x.toLowerCase())), [categories]);

  const onFile = (f: File) => {
    Papa.parse<Record<string, string>>(f, {
      header: true,
      skipEmptyLines: true,
      complete: (res) => {
        const headers = res.meta.fields ?? [];
        const m: Record<string, string> = {};
        for (const fd of FIELDS) {
          const h = headers.find((x) => fd.guess.some((g) => x.toLowerCase().replace(/[_\s]/g, "").includes(g)));
          if (h) m[fd.key] = h;
        }
        setMap(m);
        setFile({ name: f.name, headers, rows: res.data });
        setResult(null);
        setFix({});
      },
    });
  };

  const parsed = useMemo(() => {
    if (!file) return [];
    return file.rows.map((r, i) => {
      const priceRaw = (fix[i] ?? r[map.price] ?? "").toString().replace(/[£$€,Rs\s]/gi, "");
      const price = Math.round(parseFloat(priceRaw) * 100);
      const row: CsvRow = {
        name: (r[map.name] ?? "").trim(),
        category: (r[map.category] ?? "").trim(),
        price,
        description: (r[map.description] ?? "").trim(),
        tags: (r[map.tags] ?? "").split(/[,;|]/).map((x) => x.trim()).filter(Boolean),
        station: (r[map.station] ?? "").trim(),
        photo: (r[map.photo] ?? "").trim(),
      };
      let issue: string | null = null;
      if (!row.name) issue = "Missing name";
      else if (!row.category) issue = "Missing category";
      else if (!Number.isFinite(price) || price < 0) issue = "Price is not a number";
      const kind = issue ? "fix" : known.has(row.name.toLowerCase()) ? "update" : "new";
      return { i, row, issue, kind, raw: r[map.price] ?? "", newCat: !knownCats.has(row.category.toLowerCase()) };
    });
  }, [file, map, known, knownCats, fix]);
  const good = parsed.filter((p) => !p.issue && (update || p.kind !== "update"));
  const n = { new: parsed.filter((p) => p.kind === "new").length, update: parsed.filter((p) => p.kind === "update").length, fix: parsed.filter((p) => p.kind === "fix").length };

  return (
    <div className="mx-auto max-w-[1240px]">
      <Link href="/admin/menu" className="text-[14px] font-semibold text-paprika">
        ← Back to menu
      </Link>
      <h1 className="mt-2 font-serif text-[30px] md:text-[34px]">Import menu from CSV</h1>
      <div className="mt-4 flex flex-wrap gap-5 text-[14px] font-semibold">
        {["Upload file", "Match columns", "Review & import"].map((s, i) => {
          const step = !file ? 0 : result ? 3 : 1;
          const doneStep = i < step;
          return (
            <span key={s} className={`flex items-center gap-2 ${i > step ? "text-muted" : ""}`}>
              <span className={`grid h-7 w-7 place-items-center rounded-full text-[13px] ${doneStep ? "bg-ok text-[#052E16]" : i === step ? "bg-paprika text-white" : "bg-line text-ink-2"}`}>{doneStep ? "✓" : i + 1}</span>
              {s}
            </span>
          );
        })}
      </div>
      {result && (
        <div className="mt-4 rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] p-4 text-[15px]">
          Imported: <b>{result.created}</b> new items, <b>{result.updated}</b> updated{result.newCats ? `, ${result.newCats} new categories` : ""}.{" "}
          <Link href="/admin/menu" className="font-semibold text-paprika">
            See the menu
          </Link>
        </div>
      )}
      <div className="mt-4 flex flex-wrap items-start gap-3.5">
        <Card className="flex-[1_1_320px] p-5">
          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-field bg-stone p-5 text-center hover:border-espresso">
            <Icon name="upload" className="h-7 w-7" />
            <span className="text-[14px] font-semibold">{file ? file.name : "Choose a CSV file"}</span>
            <span className="text-[12.5px] text-muted">{file ? `${file.rows.length} rows · ${file.headers.length} columns` : "Exported from Excel, Google Sheets or your POS"}</span>
            <input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
          </label>
          {file && (
            <>
              <div className="mt-4 font-semibold">Match your columns</div>
              {FIELDS.map((fd) => (
                <div key={fd.key} className="flex items-center gap-2.5 py-1.5 text-[14px]">
                  <span className="w-[110px] text-ink-2">{fd.label}</span>
                  <select aria-label={fd.label} value={map[fd.key] ?? ""} onChange={(e) => setMap({ ...map, [fd.key]: e.target.value })} className={`${inputCls} h-10 flex-1`}>
                    <option value="">Not in file</option>
                    {file.headers.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
              <label className="mt-2.5 flex items-center gap-2.5 text-[14px]">
                <input type="checkbox" checked={update} onChange={(e) => setUpdate(e.target.checked)} className="h-[18px] w-[18px] accent-[#D7263D]" />
                Update items that already exist (matched by name)
              </label>
              {a.error && <p className="mt-2 text-[13px] text-paprika-dark">{a.error}</p>}
              <Btn
                kind="primary"
                className="mt-4 w-full"
                disabled={!good.length || !map.name || !map.price || !map.category}
                pending={a.pending}
                onClick={() =>
                  a.run(async () => {
                    const r = await importCsv(good.map((g) => g.row), update);
                    setResult(r);
                  })
                }
              >
                Import {good.length} items
              </Btn>
            </>
          )}
          <a href="/api/menu-template" className="mt-3 block text-center text-[13px] font-semibold text-paprika">
            Download a template CSV
          </a>
        </Card>
        <Card className="flex-[2_1_480px] overflow-hidden">
          <div className="flex flex-wrap items-center gap-2.5 border-b border-line px-4 py-3.5">
            <b>Preview</b>
            {file && (
              <>
                <Pill tone="green">{n.new} new</Pill>
                <Pill tone="sky">{n.update} updates</Pill>
                {n.fix > 0 && <Pill tone="red">{n.fix} need fixing</Pill>}
              </>
            )}
          </div>
          {!file ? (
            <p className="p-10 text-center text-[14px] text-muted">Upload a file to see what will be imported.</p>
          ) : (
            <div className="max-h-[560px] overflow-auto">
              <table className="w-full border-collapse text-[13.5px]">
                <thead className="sticky top-0 bg-white">
                  <tr className="text-left text-[12px] text-muted">
                    {["Row", "Item", "Category", "Price", "Tags", "Station", "Result"].map((h) => (
                      <th key={h} className="border-b border-line px-3 py-2.5 whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {parsed.map((p) => (
                    <tr key={p.i} className={p.issue ? "bg-[#FEF2F2]" : ""}>
                      <td className="border-b border-line-2 px-3 py-2">{p.i + 2}</td>
                      <td className="border-b border-line-2 px-3 py-2">{p.row.name || "—"}</td>
                      <td className="border-b border-line-2 px-3 py-2 whitespace-nowrap">
                        {p.row.category}
                        {p.newCat && p.row.category && <span className="ms-1 text-[11.5px] text-muted">(new)</span>}
                      </td>
                      <td className="border-b border-line-2 px-3 py-2">
                        {p.issue === "Price is not a number" ? (
                          <input aria-label="Fix price" defaultValue={p.raw} onBlur={(e) => setFix({ ...fix, [p.i]: e.target.value })} className="h-8 w-20 rounded-md border border-paprika px-2 font-mono" />
                        ) : (
                          formatMoney(p.row.price, currency)
                        )}
                      </td>
                      <td className="border-b border-line-2 px-3 py-2">{p.row.tags.join(", ")}</td>
                      <td className="border-b border-line-2 px-3 py-2">{p.row.station}</td>
                      <td className={`border-b border-line-2 px-3 py-2 font-semibold whitespace-nowrap ${p.issue ? "text-[#991B1B]" : p.kind === "update" ? "text-[#075985]" : "text-[#166534]"}`}>
                        {p.issue ?? (p.kind === "update" ? (update ? "Update" : "Skip") : "New")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {file && n.fix > 0 && <p className="border-t border-line px-4 py-3 text-[13px] text-muted">Rows that need fixing are skipped unless you fix them here.</p>}
        </Card>
      </div>
    </div>
  );
}
