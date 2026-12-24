"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useProgress } from "@react-three/drei";
export function Loading({ ready }: { ready: boolean }) {
  const { progress } = useProgress();
  const [slow, setSlow] = useState(false), [skip, setSkip] = useState(false);
  const done = ready || skip;
  useEffect(() => { const t = setTimeout(() => setSlow(true), 9000); return () => clearTimeout(t); }, []);
  useEffect(() => { document.documentElement.style.overflow = done ? "" : "hidden"; return () => { document.documentElement.style.overflow = ""; }; }, [done]);
  return (
    <AnimatePresence>{!done && (
      <motion.div className="loading" role="status" aria-label="Loading the 3D bags" exit={{ opacity: 0, scale: 1.06 }} transition={{ duration: .9, ease: [.7, 0, .2, 1] }}>
        <svg viewBox="0 0 260 130" aria-hidden>
          <motion.path d="M14 122V70a46 46 0 0 1 92 0v52" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.6, ease: "easeInOut" }} />
          <motion.path className="pk" d="M128 122 184 16l60 106" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.6, delay: .35, ease: "easeInOut" }} />
        </svg>
        <i className="bar"><b style={{ transform: `scaleX(${Math.max(.06, progress / 100)})` }} /></i>
        {slow && <button className="btn ghost" onClick={() => setSkip(true)}>Continue without waiting</button>}
      </motion.div>
    )}</AnimatePresence>
  );
}
