"use client";
import { useEffect, useRef, useState } from "react";
import { Minus, Plus, X } from "lucide-react";
import { useBag } from "@/lib/bag-context";
import type { Material } from "@/data/products";
import { clamp } from "@/lib/rig";
const light = (e: React.PointerEvent<HTMLElement>) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty("--mx", `${(e.clientX - r.left) / r.width * 100}%`); e.currentTarget.style.setProperty("--my", `${(e.clientY - r.top) / r.height * 100}%`); };

function Macro({ m, onClose }: { m: Material; onClose: () => void }) {
  const d = useRef<HTMLDialogElement>(null); const [z, setZ] = useState(1), [o, setO] = useState({ x: 50, y: 50 });
  useEffect(() => { d.current?.showModal(); }, []);
  return (
    <dialog ref={d} className="macro" aria-label={m.name} onClose={onClose} onClick={(e) => { if (e.target === d.current) d.current?.close(); }}>
      <div className="macro-in">
        <div className="macro-img" onPointerMove={(e) => { light(e); const r = e.currentTarget.getBoundingClientRect(); setO({ x: clamp((e.clientX - r.left) / r.width * 100, 0, 100), y: clamp((e.clientY - r.top) / r.height * 100, 0, 100) }); }}>
          <img src={m.img} alt={m.alt} style={{ transform: `scale(${z})`, transformOrigin: `${o.x}% ${o.y}%` }} /><i className="sheen" />
        </div>
        <div className="glass macro-bar"><div><h3>{m.name}</h3><p>{m.note}</p></div>
          <div className="tools"><button aria-label="Zoom out" disabled={z <= 1} onClick={() => setZ(clamp(z - .6, 1, 4))}><Minus size={18} /></button><button aria-label="Zoom in" disabled={z >= 3.4} onClick={() => setZ(clamp(z + .6, 1, 3.4))}><Plus size={18} /></button><button aria-label="Close" onClick={() => d.current?.close()}><X size={18} /></button></div></div>
      </div>
    </dialog>
  );
}
export function Materials() {
  const { product: p } = useBag(); const [m, setM] = useState<Material | null>(null);
  return (
    <section id="materials" className="solid mats" aria-labelledby="mat-h">
      <div className="wrap"><div className="head"><h2 id="mat-h">Come closer.</h2><p className="note">{p.materialNote}</p></div>
        <div className={`matgrid ${p.id}`}>{p.materials.map((x) => (
          <button key={x.id} className="mat" onPointerMove={light} onClick={() => setM(x)} aria-label={`${x.name}. Open macro view`}><img src={x.img} alt={x.alt} loading="lazy" /><i className="sheen" /><span className="glass"><b>{x.name}</b><em>{x.note}</em></span></button>
        ))}</div></div>
      {m && <Macro m={m} onClose={() => setM(null)} />}
    </section>
  );
}
