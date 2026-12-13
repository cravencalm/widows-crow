export const MIN_TRACK_PENCE = 150;

export const gbp = (pence: number) =>
  new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(pence / 100);

/** Sum "m:ss" durations into a readable total. */
export function totalLength(durations: string[]) {
  const secs = durations.reduce((s, d) => {
    const [m, sec] = d.split(":").map(Number);
    return s + (Number.isFinite(m) && Number.isFinite(sec) ? m * 60 + sec : 0);
  }, 0);
  if (!secs) return "";
  const h = Math.floor(secs / 3600), m = Math.floor((secs % 3600) / 60);
  return h ? `${h} hr ${m} min` : `${m} min`;
}

/** Accepts "11", "dQw4w9WgXcQ", youtu.be/…, youtube.com/watch?v=…, /shorts/…, /embed/… */
export function parseYouTubeId(input: string): string | null {
  const s = input.trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  try {
    const u = new URL(s);
    if (u.hostname.includes("youtu.be")) return u.pathname.slice(1, 12) || null;
    const v = u.searchParams.get("v");
    if (v) return v.slice(0, 11);
    const m = u.pathname.match(/\/(?:embed|shorts|live|v)\/([\w-]{11})/);
    return m ? m[1] : null;
  } catch {
    return null;
  }
}
