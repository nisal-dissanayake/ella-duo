"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useBag } from "@/lib/bag-context";
export function Addons() {
  const { product: p, bag } = useBag(); const [i, setI] = useState(0);
  useEffect(() => setI(0), [bag]); const a = p.addons[Math.min(i, p.addons.length - 1)];
  return (
    <section className="solid addons" aria-labelledby="add-h">
      <div className="wrap addons-grid">
        <figure><img src={p.addonImg} alt={p.addonAlt} loading="lazy" /><figcaption className="glass chipcap">{p.addonStatus}</figcaption></figure>
        <div><h2 id="add-h">{p.addonTitle}</h2>
          <div className="pills" role="group" aria-label="Ideas">{p.addons.map((x, k) => <button key={x.name} aria-pressed={k === i} onClick={() => setI(k)}>{x.name}</button>)}</div>
          <div className="addline" aria-live="polite"><AnimatePresence mode="wait"><motion.p key={a.name} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: .22 }}>{a.line}</motion.p></AnimatePresence></div>
          <p className="note">{p.addonNote}</p></div>
      </div>
    </section>
  );
}
