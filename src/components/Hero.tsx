"use client";
import { motion } from "framer-motion";
import { ArrowDown, Rotate3d } from "lucide-react";
import { useBag } from "@/lib/bag-context";
const ease = [.2, .7, .2, 1] as const;
export function Hero({ ready }: { ready: boolean }) {
  const { product: p, bag } = useBag();
  return (
    <>
      <section id="top" className="hero" data-shot="hero" data-stage>
        <h1 className="sr">{p.name} by Ceylon Ella Co. {p.line} {p.sub}</h1>
        <motion.div className="hero-l" key={bag} initial={{ opacity: 0, y: 26 }} animate={ready ? { opacity: 1, y: 0 } : {}} transition={{ duration: 1, delay: .5, ease }}>
          <p className="tag">{p.line}<br />{p.sub}</p><a href="#explore" className="btn"><Rotate3d size={18} /> Turn it around</a>
        </motion.div>
        <motion.div className="hero-r glass" key={bag + "r"} initial={{ opacity: 0, y: 26 }} animate={ready ? { opacity: 1, y: 0 } : {}} transition={{ duration: 1, delay: .75, ease }}>
          <b>{p.place}</b><span>{p.badge}</span>
        </motion.div>
        <a className="scroll" href="#explore" aria-label="Scroll down"><ArrowDown size={18} /></a>
      </section>
      <section className="bridge" data-shot="hero-out" data-stage aria-label="The idea">
        <motion.p initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ amount: .6 }} transition={{ duration: .9, ease }}>
          {bag === "arch" ? "The bridge carries people every single day. So does this bag." : "The hill waits for people who want the view. So does this bag."}
        </motion.p>
      </section>
    </>
  );
}
