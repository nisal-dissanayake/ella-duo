"use client";
import dynamic from "next/dynamic";
import { useCallback, useState } from "react";
import { MotionConfig } from "framer-motion";
import { BagProvider } from "@/lib/bag-context";
import { Loading } from "@/components/Loading";
import { Nav } from "@/components/Nav";
import { Room } from "@/components/Room";
import { Hero } from "@/components/Hero";
import { Explorer } from "@/components/Explorer";
import { Interior } from "@/components/Interior";
import { Features } from "@/components/Features";
import { Addons } from "@/components/Addons";
import { Materials } from "@/components/Materials";
import { Dimensions } from "@/components/Dimensions";
import { Price } from "@/components/Price";
import { Story } from "@/components/Story";
import { Finale } from "@/components/Finale";
const Stage = dynamic(() => import("@/components/Stage"), { ssr: false });

export default function Page() {
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  return (
    <MotionConfig reducedMotion="user"><BagProvider>
      <a className="skip" href="#explore">Skip to the 3D view</a>
      <Loading ready={ready} />
      <Nav />
      <div className="stage"><Room /><Stage onReady={onReady} /></div>
      <main>
        <Hero ready={ready} /><Explorer /><Interior /><Features /><Addons /><Materials /><Dimensions /><Price /><Story /><Finale />
      </main>
    </BagProvider></MotionConfig>
  );
}
