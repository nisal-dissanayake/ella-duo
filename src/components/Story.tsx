"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { BASE } from "@/data/products";
import { BLUR } from "@/data/blur";
export function Story() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger); const mm = gsap.matchMedia(root);
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top top", end: "bottom bottom", scrub: .6 }, defaults: { ease: "none" } });
      tl.fromTo(".s-a img", { scale: 1.12 }, { scale: 1, duration: .45 }, 0).to(".s-a h2", { yPercent: -60, opacity: 0, duration: .2 }, .28)
        .fromTo(".s-b", { clipPath: "polygon(0% 100%, 50% 100%, 100% 100%, 100% 100%, 0% 100%)" }, { clipPath: "polygon(0% 60%, 50% 0%, 100% 60%, 100% 100%, 0% 100%)", duration: .3 }, .3)
        .to(".s-b", { clipPath: "polygon(0% 0%, 50% 0%, 100% 0%, 100% 100%, 0% 100%)", duration: .15 }, .6)
        .fromTo(".s-b img", { scale: 1.15 }, { scale: 1, duration: .6 }, .3).fromTo(".s-b h2", { yPercent: 70, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .16 }, .62);
    });
    // images above load lazily, so measure again once they are in
    const r = new ResizeObserver(() => ScrollTrigger.refresh()); r.observe(document.body);
    return () => { r.disconnect(); mm.revert(); };
  }, []);
  return (
    <section id="story" className="story" ref={root} aria-label="One week, two bags">
      <div className="story-pin">
        <div className="scene s-a" style={BLUR.weekday}><img src={BASE + "/images/lifestyle/arch-weekday.webp"} alt="A commuter on a railway platform wearing ARCH" loading="lazy" /><h2>Weekdays<br />work.</h2></div>
        <div className="scene s-b" style={BLUR.weekend}><img src={BASE + "/images/lifestyle/peak-weekend.webp"} alt="A hiker above misty tea hills wearing PEAK" loading="lazy" /><h2>Weekends<br />wild.</h2></div>
        <p className="credit">Scenes made with AI from our bag images</p>
      </div>
    </section>
  );
}
