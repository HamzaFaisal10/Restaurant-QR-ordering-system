"use client";
import { useEffect } from "react";

export function AutoPrint() {
  useEffect(() => {
    const id = setTimeout(() => window.print(), 300);
    return () => clearTimeout(id);
  }, []);
  return null;
}

export function PrintClient() {
  return (
    <button onClick={() => window.print()} className="h-11 flex-1 rounded-xl bg-espresso font-semibold text-white">
      Print ticket (80mm)
    </button>
  );
}
