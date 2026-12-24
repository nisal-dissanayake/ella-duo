import type { BagId, Shot } from "@/data/products";
/** Shared, non-React state that the 3D stage reads every frame. */
export const rig = {
  explore: { yaw: -28, pitch: 8, dist: 3.2 } as Shot,
  exploreHome: { yaw: -28, pitch: 8, dist: 3.2 } as Shot,
  spin: false, dragging: false,
  feature: null as Shot | null,
  hotspots: [] as { el: HTMLElement; p: [number, number, number] }[],
  bag: "arch" as BagId,
  reduced: false,
};
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
