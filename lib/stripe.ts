import "server-only";
import Stripe from "stripe";

let s: Stripe | null = null;
export function stripe() {
  if (s) return s;
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY missing");
  s = new Stripe(key);
  return s;
}

export const siteUrl = () => {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").trim().replace(/\/+$/, "");
  return /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
};
