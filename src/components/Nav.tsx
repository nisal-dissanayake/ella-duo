"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { useBag } from "@/lib/bag-context";
import { BRAND, PRODUCTS, type BagId } from "@/data/products";
const LINKS = [["explore", "360°"], ["interior", "Inside"], ["features", "Features"], ["materials", "Materials"], ["size", "Size"], ["price", "Price"], ["story", "Story"]] as const;

export function Mark() { return <svg viewBox="0 0 48 26" aria-hidden className="mark"><path d="M3 24V12a8 8 0 0 1 16 0v12" /><path d="M23 24 34 3l11 21" /></svg>; }

export function Switch({ id }: { id: string }) {
  const { bag, setBag } = useBag();
  return (
    <div className="switch" role="group" aria-label="Choose a bag">
      {(Object.keys(PRODUCTS) as BagId[]).map((b) => (
        <button key={b} aria-pressed={bag === b} onClick={() => setBag(b)}>
          {bag === b && <motion.i layoutId={id} transition={{ type: "spring", stiffness: 420, damping: 36 }} />}<span>{PRODUCTS[b].name}</span>
        </button>
      ))}
    </div>
  );
}

export function Nav() {
  const [open, setOpen] = useState(false), [at, setAt] = useState("");
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setAt(e.target.id); }), { rootMargin: "-48% 0px -50% 0px" });
    document.querySelectorAll("main section[id]").forEach((s) => io.observe(s));
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false); addEventListener("keydown", esc);
    return () => { io.disconnect(); removeEventListener("keydown", esc); };
  }, []);
  return (
    <header className="nav">
      <div className="glass navbar">
        <a href="#top" className="brand" aria-label={`${BRAND.company}, back to top`}><Mark /><span>{BRAND.company}</span></a>
        <nav aria-label="Sections" className="links">{LINKS.map(([id, t]) => <a key={id} href={`#${id}`} aria-current={at === id ? "true" : undefined}>{t}</a>)}</nav>
        <Switch id="nav-pill" />
        <button className="burger" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
      </div>
      <AnimatePresence>{open && (
        <motion.nav aria-label="Sections" className="glass sheet" initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}>
          {LINKS.map(([id, t]) => <a key={id} href={`#${id}`} onClick={() => setOpen(false)}>{t}</a>)}<a href="#contact" onClick={() => setOpen(false)}>Ask about the bags</a>
        </motion.nav>
      )}</AnimatePresence>
    </header>
  );
}
