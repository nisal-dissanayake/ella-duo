"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Camera, X } from "lucide-react";
import { useBag } from "@/lib/bag-context";
export function Interior() {
  const { product: p, bag } = useBag();
  const [open, setOpen] = useState(false), [vi, setVi] = useState(0), [si, setSi] = useState<number | null>(null);
  useEffect(() => { setOpen(false); setVi(0); setSi(null); }, [bag]);
  const view = p.interior?.[vi], spot = si !== null && view ? view.spots[si] : null;
  // keep the zoomed photo inside its frame
  const shift = (c: number, z: number) => Math.min(0, Math.max((1 - z) * 100, 50 - c * z));
  const zoom = spot ? { x: `${shift(spot.x, spot.zoom)}%`, y: `${shift(spot.y, spot.zoom)}%`, scale: spot.zoom } : { x: "0%", y: "0%", scale: 1 };
  return (
    <section id="interior" className="solid inside" aria-labelledby="inside-h">
      <div className="wrap">
        <div className="head"><h2 id="inside-h">{open ? "Look inside." : "Open it."}</h2>
          {p.interior && open && <div className="tabs" role="group" aria-label="Compartments">{p.interior.map((v, i) => <button key={v.id} aria-pressed={vi === i} onClick={() => { setVi(i); setSi(null); }}>{v.label}</button>)}</div>}
        </div>
        {!p.interior || !view ? (
          <div className="missing" role="note"><Camera size={30} aria-hidden /><h3>Photo needed: inside PEAK</h3><p>The real PEAK has not arrived yet, so we do not know its inside. We will not guess it here.</p><p className="dim">Needed: main compartment open, shot from above, and the front pocket open.</p></div>
        ) : (
          <div className="inside-grid">
            <div className="frame">
              <AnimatePresence initial={false}>
                {!open ? (
                  <motion.button key="closed" className="closed" aria-label="Open the bag" onClick={() => setOpen(true)} exit={{ opacity: 0, scale: 1.7 }} transition={{ duration: .9, ease: [.6, 0, .2, 1] }}>
                    <img src={p.front} alt={`${p.name} closed, front view`} loading="lazy" /><span className="btn">Open the bag</span>
                  </motion.button>
                ) : (
                  <motion.div key={view.id} className="opened" initial={{ clipPath: "ellipse(4% 2% at 50% 40%)" }} animate={{ clipPath: "ellipse(90% 90% at 50% 50%)" }} exit={{ opacity: 0 }} transition={{ duration: 1.1, ease: [.6, 0, .2, 1] }}>
                    <motion.div className="pan" style={{ originX: 0, originY: 0 }} animate={zoom} transition={{ duration: .9, ease: [.3, .7, .2, 1] }}>
                      <img src={view.img} alt={view.alt} />
                      {view.spots.map((s, i) => <button key={s.id} className="dot" style={{ left: `${s.x}%`, top: `${s.y}%`, scale: spot ? 1 / spot.zoom : 1 }} aria-label={s.name} aria-pressed={si === i} onClick={() => setSi(si === i ? null : i)}><i /></button>)}
                    </motion.div>
                    <AnimatePresence mode="wait">{spot && <motion.div key={spot.id} className="glass spotcard" aria-live="polite" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}>
                      <button aria-label="Zoom back out" onClick={() => setSi(null)}><X size={18} /></button><h3>{spot.name}</h3><p>{spot.purpose}</p></motion.div>}</AnimatePresence>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <div className="inside-list">
              {open ? <><ul>{view.spots.map((s, i) => <li key={s.id}><button aria-pressed={si === i} onClick={() => setSi(si === i ? null : i)}>{s.name}</button>{si === i && <p className="only-phone">{s.purpose}</p>}</li>)}</ul>
                <p className="note">{view.note}</p><button className="btn ghost" onClick={() => { setOpen(false); setSi(null); }}>Close the bag</button></>
                : <p className="lead">Two compartments, seen in photos of the real bag.</p>}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
