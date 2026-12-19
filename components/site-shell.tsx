"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";

const audienceChoices = [
  { name: "Students", href: "/for/students", line: "Build confidence. Find your people." },
  { name: "Working Professionals", href: "/for/professionals", line: "Connect across domains and grow your practice." },
  { name: "Startups & Builders", href: "/for/startups", line: "Test ideas and meet fellow builders." },
] as const;
const nav = [
  { href: "/programs", label: "Initiatives" },
  { href: "/events", label: "Activities" },
  { href: "/booth", label: "Speaker Booth" },
  { href: "/about", label: "About" },
];
const audienceStorageKey = "iu-audience";
function readAudience() {
  try {
    const stored = localStorage.getItem(audienceStorageKey);
    return audienceChoices.find((choice) => choice.name === stored)?.name ?? "";
  } catch {
    return "";
  }
}
function storeAudience(value: string) {
  try {
    localStorage.setItem(audienceStorageKey, value);
  } catch {
    // The site remains usable when browser storage is disabled.
  }
}

export function SiteShell({ children }: { children: React.ReactNode }) {
  const [menu, setMenu] = useState(false);
  const [audience, setAudience] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const previousOverflow = useRef("");

  useEffect(() => {
    const frame = requestAnimationFrame(() => setAudience(readAudience()));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!menu) return;
    const trigger = triggerRef.current;
    previousOverflow.current = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusFrame = requestAnimationFrame(() => menuRef.current?.querySelector<HTMLElement>("button, a")?.focus());
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setMenu(false);
        return;
      }
      if (event.key !== "Tab" || !menuRef.current) return;
      const items = Array.from(menuRef.current.querySelectorAll<HTMLElement>('a[href],button:not([disabled])'));
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      cancelAnimationFrame(focusFrame);
      document.body.style.overflow = previousOverflow.current;
      document.removeEventListener("keydown", onKeyDown);
      if (trigger?.isConnected) requestAnimationFrame(() => trigger.focus());
    };
  }, [menu]);

  const selectedAudience = audienceChoices.find((choice) => choice.name === audience);
  function chooseAudience(value: string) {
    setAudience(value);
    storeAudience(value);
  }
  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <header className="nav-wrap">
        <nav className="nav" aria-label="Main navigation">
          <Link href="/" className="wordmark" aria-label="InteractUp home">
            <Image src="/brand/interactup-logo.png" width={36} height={36} alt="" priority />
            <span>INTERACTUP</span>
          </Link>
          <div className="nav-links">{nav.map((item) => <Link key={item.href} href={item.href}>{item.label}</Link>)}</div>
          <Link className="btn btn-primary nav-cta" href={selectedAudience?.href ?? "/quiz"}>
            {selectedAudience ? `For ${selectedAudience.name}` : "Find your circle"}<ArrowUpRight size={15} />
          </Link>
          <button ref={triggerRef} className="menu-toggle" aria-label={menu ? "Close menu" : "Open menu"} aria-expanded={menu} aria-controls="mobile-site-menu" onClick={() => setMenu((open) => !open)}>
            {menu ? <X size={20} /> : <Menu size={20} />}
          </button>
        </nav>
      </header>
      {menu && <div ref={menuRef} id="mobile-site-menu" className="mobile-menu" role="dialog" aria-modal="true" aria-label="Site navigation">
        <button className="menu-toggle" style={{ position: "absolute", top: 24, right: 22 }} aria-label="Close menu" onClick={() => setMenu(false)}><X /></button>
        {nav.map((item) => <Link onClick={() => setMenu(false)} key={item.href} href={item.href}>{item.label}</Link>)}
        <span className="mobile-small">Choose your circle</span>
        {audienceChoices.map((choice) => <Link className="mobile-small" onClick={() => { chooseAudience(choice.name); setMenu(false); }} key={choice.name} href={choice.href}>{choice.name}</Link>)}
        <a className="mobile-small" href="https://chat.whatsapp.com/HrgxdxPQEn9DAlp4PFH6d0" target="_blank" rel="noopener noreferrer">Join the WhatsApp community ↗</a>
      </div>}
      {children}
      <SiteFooter audience={audience} onAudience={chooseAudience} />
    </>
  );
}

function SiteFooter({ audience, onAudience }: { audience: string; onAudience: (value: string) => void }) {
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setStatus("");
    try {
      const response = await fetch("/api/forms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "newsletter", name: "Community subscriber", email, message: "Opted in to occasional InteractUp community updates.", website }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Please try again shortly.");
      setStatus("Request received. The team will follow up if updates become available.");
      setEmail("");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return <footer className="footer"><div className="container">
    <div className="footer-grid">
      <div><Link className="wordmark" href="/"><Image src="/brand/interactup-logo.png" width={36} height={36} alt="" /><span>INTERACTUP</span></Link>
        <p className="body-copy" style={{ fontSize: 14, maxWidth: 290 }}>Accelerating Potential.<br />A free global public speaking and leadership community.</p>
        <div className="partner-wall" style={{ marginTop: 22 }}>
          <a className="quiet-pill" href="https://www.instagram.com/interactup/" target="_blank" rel="noopener noreferrer">Instagram ↗</a>
          <a className="quiet-pill" href="https://www.linkedin.com/company/interactup/" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>
          <a className="quiet-pill" href="https://wa.me/918383848516" target="_blank" rel="noopener noreferrer">WhatsApp ↗</a>
        </div>
      </div>
      <div className="footer-col"><span className="eyebrow">Explore</span><Link href="/events">Activities</Link><Link href="/programs">Initiatives</Link><Link href="/gallery">Gallery</Link><Link href="/faq">FAQ</Link><Link href="/contact">Contact</Link></div>
      <div className="footer-col"><span className="eyebrow">Your circle</span>{audienceChoices.map((choice) => <Link key={choice.name} href={choice.href} onClick={() => onAudience(choice.name)}>{choice.name}</Link>)}<Link href="/immersion">University Immersion</Link><Link href="/committee">National Core Committee</Link></div>
      <div className="footer-col"><span className="eyebrow">Stay in the room</span><form className="newsletter" onSubmit={submit}>
        <label className="mono" htmlFor="newsletter-email">Request occasional community updates</label>
        <div className="honeypot" aria-hidden="true"><label htmlFor="newsletter-website">Website</label><input id="newsletter-website" tabIndex={-1} autoComplete="off" value={website} onChange={(event) => setWebsite(event.target.value)} /></div>
        <input id="newsletter-email" type="email" required maxLength={254} autoComplete="email" placeholder="Your email" value={email} onChange={(event) => setEmail(event.target.value)} />
        <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? "Sending…" : "Request updates"}<ArrowUpRight size={15} /></button>
        <span aria-live="polite" role={status && status.startsWith("Something") ? "alert" : "status"} className="field-help">{status || "Your address is stored so the team can respond; no automated newsletter is configured."}</span>
      </form></div>
    </div>
    <div className="footer-word" aria-hidden="true">INTERACTUP</div>
    <div className="footer-bottom"><span>© 2026 InteractUp Community. Created for students and builders.</span><span>{audience ? `For ${audience}` : "Accelerating Potential"}</span><div style={{ display: "flex", gap: 18 }}><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/accessibility">Accessibility</Link><Link href="/admin">Team sign in</Link></div></div>
  </div></footer>;
}

export function AudiencePicker({ current }: { current?: string }) {
  const [selected, setSelected] = useState(current || "");
  useEffect(() => {
    if (current) return;
    const frame = requestAnimationFrame(() => setSelected(readAudience()));
    return () => cancelAnimationFrame(frame);
  }, [current]);
  function choose(name: string) { setSelected(name); storeAudience(name); }
  return <div className="grid-3 audience-grid">{audienceChoices.map((choice, index) => <Link key={choice.name} href={choice.href} onClick={() => choose(choice.name)} className="audience-tile surface card spotlight" style={{ opacity: selected && selected !== choice.name ? 0.72 : 1 }}>
    <span className="tile-number">0{index + 1} / {choice.name.toUpperCase()}</span><div><h3>{choice.name}</h3><p>{choice.line}</p></div>
    <div className="tile-bottom"><span className="mono">{selected === choice.name ? "YOUR PATH" : "CHOOSE YOUR PATH"}</span><ArrowUpRight className="arrow" size={19} /></div>
  </Link>)}</div>;
}
