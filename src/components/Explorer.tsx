"use client";
import { useRef, useState } from "react";
import { Minus, Plus, RotateCcw, RotateCw } from "lucide-react";
import { useBag } from "@/lib/bag-context";
import { clamp, rig } from "@/lib/rig";
const VIEWS = { Front: [0, 4], Left: [90, 4], Back: [180, 6], Right: [-90, 4], Top: [0, 72], Base: [0, -62] } as const;
type View = keyof typeof VIEWS;
const MIN = 1.35, MAX = 3.8;

export function Explorer() {
  const { product: p } = useBag();
  const [view, setView] = useState<View | null>(null), [spin, setSpin] = useState(false), [touched, setTouched] = useState(false), [zoom, setZoom] = useState(rig.explore.dist);
  const pts = useRef(new Map<number, { x: number; y: number }>()), pinch = useRef(0);
  const stopSpin = () => { rig.spin = false; setSpin(false); };
  const setDist = (d: number) => { rig.explore.dist = clamp(d, MIN, MAX); setZoom(rig.explore.dist); };
  const turn = (dx: number, dy: number) => { rig.explore.yaw += dx; rig.explore.pitch = clamp(rig.explore.pitch + dy, -75, 80); setView(null); setTouched(true); };
  const go = (v: View) => { stopSpin(); const [y, pt] = VIEWS[v]; const base = Math.round((rig.explore.yaw - y) / 360) * 360; rig.explore = { ...rig.explore, yaw: base + y, pitch: pt }; setView(v); setTouched(true); };
  const reset = () => { stopSpin(); rig.explore = { ...rig.exploreHome }; setZoom(rig.explore.dist); setView(null); };
  const gap = () => { const [a, b] = [...pts.current.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  const up = (e: React.PointerEvent) => { pts.current.delete(e.pointerId); pinch.current = 0; if (!pts.current.size) rig.dragging = false; };
  return (
    <section id="explore" className="explore" data-shot="explore" data-stage aria-labelledby="explore-h">
      <div className="surface" role="application" tabIndex={0} aria-label={`${p.name} 3D view. Use the arrow keys to turn, plus and minus to zoom, 0 to reset.`}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); stopSpin(); rig.dragging = true; if (pts.current.size === 2) pinch.current = gap(); }}
        onPointerMove={(e) => { const o = pts.current.get(e.pointerId); if (!o) return; const n = { x: e.clientX, y: e.clientY }; pts.current.set(e.pointerId, n);
          if (pts.current.size === 2) { const g = gap(); if (pinch.current) setDist(rig.explore.dist * pinch.current / g); pinch.current = g; return; }
          turn((n.x - o.x) * .42, (n.y - o.y) * .32); }}
        onPointerUp={up} onPointerCancel={up}
        onKeyDown={(e) => { const k: Record<string, () => void> = { ArrowLeft: () => turn(-12, 0), ArrowRight: () => turn(12, 0), ArrowUp: () => turn(0, -8), ArrowDown: () => turn(0, 8), "+": () => setDist(zoom - .25), "=": () => setDist(zoom - .25), "-": () => setDist(zoom + .25), "0": reset }; if (k[e.key]) { e.preventDefault(); k[e.key](); } }} />
      <div className="explore-head"><h2 id="explore-h">See every side.</h2><p className={touched ? "hint gone" : "hint"}>Drag to turn</p></div>
      <div className="explore-foot">
        <div className="glass bar3d">
          <div className="views" role="group" aria-label="Camera views">{(Object.keys(VIEWS) as View[]).map((v) => <button key={v} aria-pressed={view === v} onClick={() => go(v)}>{v}</button>)}</div>
          <div className="tools">
            <button aria-label="Zoom out" disabled={zoom >= MAX - .01} onClick={() => setDist(zoom + .35)}><Minus size={18} /></button>
            <button aria-label="Zoom in" disabled={zoom <= MIN + .01} onClick={() => setDist(zoom - .35)}><Plus size={18} /></button>
            <button aria-label="Slow turn" aria-pressed={spin} onClick={() => { rig.spin = !spin; setSpin(!spin); setView(null); }}><RotateCw size={18} /></button>
            <button aria-label="Reset the view" onClick={reset}><RotateCcw size={18} /></button>
          </div>
        </div>
        <p className="note">{p.modelNote}</p>
      </div>
    </section>
  );
}
