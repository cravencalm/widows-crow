"use client";

import { useState } from "react";

export default function LoginPage() {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const res = await fetch("/api/admin/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: pw }) });
    if (res.ok) window.location.href = "/admin";
    else { setErr((await res.json()).error || "Login failed"); setBusy(false); }
  }

  return (
    <main className="admin-login">
      <form className="form panel" onSubmit={submit} style={{ width: "min(420px, 92vw)" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="Widow's Crow" style={{ width: 120, margin: "0 auto" }} />
        <h1 style={{ fontSize: "1.3rem", textAlign: "center" }}>Admin</h1>
        <div className="field">
          <label htmlFor="admin-password">Password</label>
          <input id="admin-password" type="password" autoFocus autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} required />
        </div>
        {err && <p className="status err">{err}</p>}
        <button className="btn btn-blood" disabled={busy} id="admin-login">{busy ? "Checking…" : "Enter"}</button>
      </form>
    </main>
  );
}
