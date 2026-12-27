"use client";
import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { useBag } from "@/lib/bag-context";
/** outlines measured on the studio images, in % of the square picture */
const BOX = { arch: { h: 11.5, f: [18, 16, 82, 93.5], s: [26, 9, 62, 92.5] }, peak: { h: 9, f: [23.5, 12.2, 78.5, 93.5], s: [37, 13.5, 63, 93.5] } } as const;
export function Dimensions() {
  const { product: p, bag } = useBag(); const ref = useRef<HTMLDivElement>(null), on = useInView(ref, { amount: .35 });
  const get = (k: string) => p.dims.find((d) => d.key === k)!; const { h, f, s } = BOX[bag];
  const Line = ({ d, delay }: { d: string; delay: number }) => <motion.path d={d} initial={false} animate={{ pathLength: on ? 1 : 0 }} transition={{ duration: 1.1, delay: on ? delay : 0, ease: [.5, 0, .2, 1] }} />;
  const Tag = ({ k, x, y, v }: { k: string; x: number; y: number; v?: boolean }) => <motion.span className={v ? "dtag v" : "dtag"} style={{ left: `${x}%`, top: `${y}%` }} initial={false} animate={{ opacity: on ? 1 : 0 }} transition={{ delay: on ? .8 : 0 }}><b>{get(k).label}</b> {get(k).value ?? "to be measured"}</motion.span>;
  return (
    <section id="size" className="solid size" aria-labelledby="size-h">
      <div className="wrap"><h2 id="size-h">The size of it.</h2>
        <div className="dgrid" ref={ref} key={bag}>
          <figure><img src={p.front} alt={`${p.name} front view with height and width lines`} loading="lazy" />
            <svg viewBox="0 0 100 100" aria-hidden><Line delay={0} d={`M${h - 2.5} ${f[1]}h5M${h} ${f[1]}V${f[3]}M${h - 2.5} ${f[3]}h5`} /><Line delay={.25} d={`M${f[0]} 96.5v3M${f[0]} 98H${f[2]}M${f[2]} 96.5v3`} /></svg><Tag k="h" x={h} y={55} v /><Tag k="w" x={50} y={98} /></figure>
          <figure><img src={p.side} alt={`${p.name} side view with a depth line`} loading="lazy" />
            <svg viewBox="0 0 100 100" aria-hidden><Line delay={.5} d={`M${s[0]} 96.5v3M${s[0]} 98H${s[2]}M${s[2]} 96.5v3`} /></svg><Tag k="d" x={(s[0] + s[2]) / 2} y={98} /></figure>
          <dl>{p.dims.map((d) => <div key={d.key}><dt>{d.label}</dt><dd className={d.value ? "" : "tbd"}>{d.value ?? "To be measured"}</dd></div>)}</dl>
        </div>
        <p className="note">We only print numbers we have measured on the real bag. The side view is made from our photos.</p>
      </div>
    </section>
  );
}
