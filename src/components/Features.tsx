"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useBag } from "@/lib/bag-context";
import { rig } from "@/lib/rig";
export function Features() {
  const { product: p, bag } = useBag();
  const [i, setI] = useState(0); const dots = useRef<(HTMLButtonElement | null)[]>([]), tabs = useRef<HTMLDivElement>(null);
  const idx = Math.min(i, p.features.length - 1), f = p.features[idx], n = p.features.length;
  useEffect(() => setI(0), [bag]);
  useEffect(() => { rig.feature = { ...f.shot, focus: f.point }; const t = tabs.current, b = t?.children[idx] as HTMLElement | undefined; if (t && b) t.scrollTo({ left: b.offsetLeft - t.clientWidth / 2 + b.offsetWidth / 2, behavior: "smooth" }); }, [f, idx]);
  useEffect(() => { rig.hotspots = p.features.flatMap((x, k) => dots.current[k] ? [{ el: dots.current[k]!, p: x.point }] : []); return () => { rig.hotspots = []; }; }, [p]);
  return (
    <section id="features" className="features" data-shot="features" data-stage aria-labelledby="feat-h">
      <div className="pin">
        <div className="dots">{p.features.map((x, k) => <button key={p.id + x.id} ref={(e) => { dots.current[k] = e; }} className="dot" aria-label={x.name} aria-pressed={k === idx} onClick={() => setI(k)}><i /></button>)}</div>
        <div className="feat-ui">
          <h2 id="feat-h">{p.featureTitle}</h2>
          <div className="feat-tabs" ref={tabs} role="group" aria-label="Features">{p.features.map((x, k) => <button key={x.id} aria-pressed={k === idx} onClick={() => setI(k)}>{x.name}</button>)}</div>
          <div className="glass feat-card" aria-live="polite">
            <AnimatePresence mode="wait"><motion.div key={p.id + f.id} initial={{ opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -14 }} transition={{ duration: .28 }}>
              <span className="chip">{p.featureStatus}</span><h3>{f.name}</h3><p className="why">{f.why}</p>
              <dl><dt>What</dt><dd>{f.what}</dd><dt>Where</dt><dd>{f.where}</dd><dt>How</dt><dd>{f.how}</dd></dl>
            </motion.div></AnimatePresence>
            <div className="pager"><button aria-label="Previous feature" onClick={() => setI((idx + n - 1) % n)}><ChevronLeft size={20} /></button><button aria-label="Next feature" onClick={() => setI((idx + 1) % n)}><ChevronRight size={20} /></button></div>
          </div>
        </div>
      </div>
    </section>
  );
}
