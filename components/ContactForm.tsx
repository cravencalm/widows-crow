"use client";

import { useState } from "react";

export default function ContactForm() {
  const [status, setStatus] = useState<"idle" | "sending" | "ok" | "err">("idle");
  const [msg, setMsg] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setStatus("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong");
      setStatus("ok");
      setMsg("Message sent. We'll be in touch.");
      form.reset();
    } catch (err) {
      setStatus("err");
      setMsg(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  return (
    <form className="form panel" onSubmit={onSubmit}>
      <div className="field"><label htmlFor="name">Name</label><input id="name" name="name" required maxLength={100} /></div>
      <div className="field"><label htmlFor="email">Email</label><input id="email" name="email" type="email" required maxLength={200} /></div>
      <div className="field"><label htmlFor="subject">Subject</label><input id="subject" name="subject" maxLength={150} /></div>
      <div className="field"><label htmlFor="message">Message</label><textarea id="message" name="message" rows={6} required maxLength={5000} /></div>
      <input className="hp" name="company" tabIndex={-1} autoComplete="off" aria-hidden />
      <button id="contact-submit" className="btn btn-blood" disabled={status === "sending"}>
        {status === "sending" ? "Sending…" : "Send message"}
      </button>
      {msg && <p className={`status ${status}`} role="status">{msg}</p>}
    </form>
  );
}
