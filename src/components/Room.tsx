"use client";
import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useBag } from "@/lib/bag-context";
/** The showroom behind the bag: a lit arch for ARCH, a lit ridge for PEAK. */
export function Room() {
  const { bag, product } = useBag();
  const word = useRef<HTMLDivElement>(null), shape = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let id = 0;
    const run = () => { id = 0; const p = Math.min(1.6, scrollY / innerHeight);
      if (word.current) { word.current.style.opacity = String(Math.max(0, 1 - p * 1.6)); word.current.style.transform = `translate3d(0,${-p * 22}vh,0)`; }
      if (shape.current) shape.current.style.transform = `translate3d(0,${p * 5}vh,0) scale(${1 + p * .1})`; };
    const on = () => { id ||= requestAnimationFrame(run); }; addEventListener("scroll", on, { passive: true }); run();
    return () => { removeEventListener("scroll", on); cancelAnimationFrame(id); };
  }, []);
  return (
    <div className="room" aria-hidden>
      <div ref={shape} className="shape"><AnimatePresence mode="popLayout">
        <motion.svg key={bag} viewBox="0 0 1000 700" preserveAspectRatio="xMidYMax meet" initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 1.1, ease: [.2, .7, .2, 1] }}>
          <defs><linearGradient id={`g-${bag}`} x2="0" y2="1"><stop offset="0" stopColor="var(--glow)" stopOpacity=".95" /><stop offset="1" stopColor="var(--glow)" stopOpacity=".12" /></linearGradient></defs>
          {bag === "arch"
            ? <><path d="M250 700V310a250 250 0 0 1 500 0v390Z" fill={`url(#g-${bag})`} /><path d="M215 700V310a285 285 0 0 1 570 0v390" fill="none" stroke="var(--glow)" strokeOpacity=".28" strokeWidth="2" /></>
            : <g transform="translate(-260 0) scale(1.52 1)"><path d="M60 700 C190 640 270 520 350 400 C410 305 455 120 520 78 C590 130 640 300 720 420 C790 530 860 650 960 700Z" fill={`url(#g-${bag})`} /><path d="M-10 700 C160 600 250 470 330 350 C400 240 440 60 520 30 C610 80 660 260 750 390 C830 510 900 620 1010 700" fill="none" stroke="var(--glow)" strokeOpacity=".28" strokeWidth="2" /></g>}
        </motion.svg></AnimatePresence></div>
      <div ref={word} className="bigword"><AnimatePresence mode="popLayout"><motion.span key={bag} initial={{ opacity: 0, y: "18%" }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: "-12%" }} transition={{ duration: .9, ease: [.2, .7, .2, 1] }}>{product.name}</motion.span></AnimatePresence></div>
      <div className="floor" />
    </div>
  );
}
