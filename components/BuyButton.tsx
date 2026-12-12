"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { FaShoppingBag } from "react-icons/fa";
import { gbp } from "@/lib/utils";

type Props = { type: "track" | "album"; id: string; title: string; minPence: number; small?: boolean; label?: string };

/** "Buy" with pay-what-you-want: minimum price pre-filled, buyer may increase it. */
export default function BuyButton({ type, id, title, minPence, small, label }: Props) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState((minPence / 100).toFixed(2));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const pence = Math.round(parseFloat(amount) * 100);
  const valid = Number.isFinite(pence) && pence >= minPence;

  async function checkout() {
    setBusy(true);
    setErr("");
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, id, amount: pence }),
      });
      const text = await res.text();
      const data = text ? (JSON.parse(text) as { url?: string; error?: string }) : {};
      if (!res.ok || !data.url) throw new Error(data.error || `Checkout unavailable (${res.status})`);
      window.location.assign(data.url);
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <>
      <button id={`buy-${id}`} className={small ? "buy-chip" : "btn btn-blood"} onClick={() => setOpen(true)} aria-label={`Buy ${title}`}>
        <FaShoppingBag size={11} /> {label ?? `${gbp(minPence)}${small ? "" : "+"}`}
      </button>
      {open && typeof document !== "undefined" && createPortal(
        <div className="modal" role="dialog" aria-modal="true" aria-label={`Buy ${title}`} onClick={() => !busy && setOpen(false)}>
          <div className="modal-card panel" onClick={(e) => e.stopPropagation()}>
            <span className="eyebrow">{type === "album" ? "Album download" : "MP3 download"}</span>
            <h3>{title}</h3>
            <div className="divider" />
            <p className="lead" style={{ fontSize: "1rem" }}>
              Minimum {gbp(minPence)}. Feel free to pay more to support the band.
            </p>
            <div className="quick-amounts">
              {[minPence, minPence + 100, minPence + 350].map((p) => (
                <button key={p} type="button" className={pence === p ? "on" : ""} onClick={() => setAmount((p / 100).toFixed(2))}>{gbp(p)}</button>
              ))}
            </div>
            <div className="field">
              <label htmlFor={`amt-${id}`}>Your price (£)</label>
              <input id={`amt-${id}`} type="number" inputMode="decimal" min={minPence / 100} step="0.50" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </div>
            {!valid && <p className="status err">Minimum is {gbp(minPence)}</p>}
            {err && <p className="status err">{err}</p>}
            <div style={{ display: "flex", gap: ".8rem", marginTop: "1rem" }}>
              <button className="btn btn-blood" disabled={!valid || busy} onClick={checkout} id={`checkout-${id}`}>
                {busy ? "Redirecting…" : `Pay ${valid ? gbp(pence) : ""}`}
              </button>
              <button className="btn" onClick={() => setOpen(false)} disabled={busy}>Cancel</button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
