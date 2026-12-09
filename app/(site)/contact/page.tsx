import type { Metadata } from "next";
import ContactForm from "@/components/ContactForm";
import { SocialLinks } from "@/components/Footer";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch with Widow's Crow for bookings, press and enquiries.",
};

export default function ContactPage() {
  return (
    <>
      <section className="page-head">
        <div className="container">
          <span className="eyebrow">Send a raven</span>
          <h1>Contact</h1>
        </div>
      </section>
      <section className="section">
        <div className="container split" style={{ alignItems: "start" }}>
          <div className="reveal">
            <h2>Get in touch</h2>
            <div className="divider" />
            <p className="lead">Contact Widow&apos;s Crow.</p>
            <p style={{ marginTop: "1.5rem" }}><a href={`mailto:${site.email}`}>{site.email}</a></p>
            <div style={{ display: "flex" }}><SocialLinks /></div>
          </div>
          <div className="reveal"><ContactForm /></div>
        </div>
      </section>
    </>
  );
}
