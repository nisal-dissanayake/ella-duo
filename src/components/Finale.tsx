"use client";
import { useState } from "react";
import { motion } from "framer-motion";
import { Check, Copy, Send } from "lucide-react";
import { BASE, BRAND } from "@/data/products";
import { BLUR } from "@/data/blur";
import { Mark } from "./Nav";
const PICK = { ARCH: "ARCH", PEAK: "PEAK", Both: "ARCH and PEAK" } as const, ASK = { "Price": "How much for", "When it is ready": "When can I get", "See it in person": "Where can I see" } as const;
export function Finale() {
  const [b, setB] = useState<keyof typeof PICK>("Both"), [q, setQ] = useState<keyof typeof ASK>("Price"), [st, setSt] = useState<"" | "ok" | "no">("");
  const msg = `Hi ${BRAND.company}! ${ASK[q]} ${PICK[b]}?`;
  const copy = async () => { try { await navigator.clipboard.writeText(msg); setSt("ok"); } catch { setSt("no"); } setTimeout(() => setSt(""), 4000); };
  return (
    <section id="contact" className="finale" aria-labelledby="fin-h">
      <img className="finale-bg" style={BLUR.finale} src={BASE + "/images/lifestyle/duo-finale.webp"} alt="ARCH and PEAK side by side on a rock at dusk, with a stone arch bridge behind them" loading="lazy" />
      <motion.div className="finale-in" initial={{ opacity: 0, y: 50 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .25 }} transition={{ duration: 1, ease: [.2, .7, .2, 1] }}>
        <h2 id="fin-h">The Duo for your double life.</h2>
        <p className="points">ARCH carries your work. PEAK carries your adventure. Both are named after places in Ella.</p>
        <div className="glass ask">
          <div role="group" aria-label="Which bag">{(Object.keys(PICK) as (keyof typeof PICK)[]).map((x) => <button key={x} aria-pressed={b === x} onClick={() => setB(x)}>{x}</button>)}</div>
          <div role="group" aria-label="Your question">{(Object.keys(ASK) as (keyof typeof ASK)[]).map((x) => <button key={x} aria-pressed={q === x} onClick={() => setQ(x)}>{x}</button>)}</div>
          <p className="msg">{msg}</p>
          <div className="row"><button className="btn ghost" onClick={copy}>{st === "ok" ? <Check size={18} /> : <Copy size={18} />}{st === "ok" ? "Copied" : "Copy message"}</button>
            <a className="btn" href={BRAND.instagram} target="_blank" rel="noopener noreferrer" onClick={copy}><Send size={18} /> Send on Instagram</a></div>
          <p className="note" aria-live="polite">{st === "ok" ? "Copied. Paste it in our Instagram chat." : st === "no" ? "Your browser blocked copying. Select the message and copy it." : `Opens ${BRAND.handle}`}</p>
        </div>
      </motion.div>
      <footer><span><Mark /> {BRAND.company}</span><span>{BRAND.hashtag}</span></footer>
    </section>
  );
}
