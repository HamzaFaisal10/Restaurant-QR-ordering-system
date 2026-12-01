"use client";
import { useState } from "react";
import { cancelOrder, markPaid, refundOrder } from "@/app/admin/actions";
import { formatMoney } from "@/lib/util";
import { Btn, inputCls, labelCls, useAction } from "./kit";

export function OrderActions({ id, total, refunded, paymentStatus, paymentMethod, cardLabel, currency, status }: { id: string; total: number; refunded: number; paymentStatus: string; paymentMethod: string; cardLabel: string | null; currency: string; status: string }) {
  const left = total - refunded;
  const [amount, setAmount] = useState(((left > 0 ? left : 0) / 100).toFixed(currency === "PKR" ? 0 : 2));
  const [reason, setReason] = useState("");
  const a = useAction();
  const [confirm, setConfirm] = useState(false);
  return (
    <div>
      <div className="mt-3.5 flex flex-wrap gap-2">
        <a href={`/station/ticket/${id}`} target="_blank" className="inline-flex h-11 flex-1 items-center justify-center rounded-xl border border-field bg-white px-4 text-[14px] font-semibold">
          Reprint ticket
        </a>
        {paymentStatus === "unpaid" && (
          <Btn kind="dark" className="flex-1" pending={a.pending} onClick={() => a.run(() => markPaid(id))}>
            Mark paid
          </Btn>
        )}
        {status !== "cancelled" && !["served", "collected"].includes(status) && (
          <Btn className="flex-1" onClick={() => setConfirm(true)}>
            Cancel order
          </Btn>
        )}
      </div>
      {confirm && (
        <div className="mt-2.5 rounded-xl border border-paprika bg-paprika-soft p-3 text-[13.5px]">
          Cancel this order{paymentStatus === "paid" ? ` and refund ${formatMoney(left, currency)}` : ""}? The kitchen tickets will be removed.
          <div className="mt-2 flex gap-2">
            <Btn kind="primary" pending={a.pending} onClick={() => a.run(() => cancelOrder(id), () => setConfirm(false))}>
              Yes, cancel
            </Btn>
            <Btn onClick={() => setConfirm(false)}>Keep it</Btn>
          </div>
        </div>
      )}
      {paymentStatus !== "unpaid" && left > 0 && (
        <div className="mt-3.5 rounded-[14px] border border-[#F5C6CC] bg-[#FDF4F5] p-3.5">
          <div className="font-semibold">Refund</div>
          <div className="mt-2 flex gap-2">
            <label className={`${labelCls} flex-1`}>
              Amount
              <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" className={`${inputCls} mt-1 font-mono font-bold`} />
            </label>
            <label className={`${labelCls} flex-[1.4]`}>
              Reason
              <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. item sent back" className={`${inputCls} mt-1`} />
            </label>
          </div>
          {a.error && <p className="mt-2 text-[13px] text-paprika-dark">{a.error}</p>}
          <Btn
            kind="primary"
            className="mt-2.5 w-full"
            pending={a.pending}
            onClick={() => a.run(() => refundOrder(id, Math.round(parseFloat(amount || "0") * 100), reason || "Refund"))}
          >
            Refund {formatMoney(Math.round(parseFloat(amount || "0") * 100) || 0, currency)} {paymentMethod === "card" && cardLabel ? `to ${cardLabel}` : "(cash back)"}
          </Btn>
        </div>
      )}
    </div>
  );
}
