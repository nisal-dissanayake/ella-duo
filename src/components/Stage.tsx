"use client";
import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { BASE, PRODUCTS, type BagId, type Shot } from "@/data/products";
import { useBag } from "@/lib/bag-context";
import { clamp, rig } from "@/lib/rig";

const FOV = 28, D2R = Math.PI / 180;
type Frame = Shot & { x: number; y: number };
const ZERO: [number, number, number] = [0, 0, 0];

/** Where the bag sits for each see-through section, desktop and phone. */
function frames(narrow: boolean): Record<string, () => Frame> {
  return {
    hero: () => ({ yaw: -24, pitch: 5, dist: 3.05, x: 0, y: narrow ? .02 : -.035 }),
    "hero-out": () => ({ yaw: 40, pitch: 10, dist: 2.35, x: narrow ? 0 : .17, y: narrow ? .08 : 0 }),
    explore: () => ({ ...rig.explore, x: 0, y: narrow ? .06 : -.005 }),
    features: () => ({ ...(rig.feature ?? { yaw: 30, pitch: 8, dist: 2.4 }), x: narrow ? 0 : -.2, y: narrow ? .2 : 0 }),
  };
}

function Bag({ id, visible, onReady }: { id: BagId; visible: boolean; onReady: () => void }) {
  const { scene } = useGLTF(PRODUCTS[id].model, false, true);
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    scene.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      if (!m) return;
      if (m.map) m.map.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
      m.envMapIntensity = 1;
    });
    onReady();
  }, [scene, gl, onReady]);
  return <primitive object={scene} position={[0, -.5, 0]} visible={visible} />;
}

function Shadow() {
  const tex = useMemo(() => {
    const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!;
    const r = g.createRadialGradient(64, 64, 4, 64, 64, 62); r.addColorStop(0, "rgba(0,0,0,.75)"); r.addColorStop(.45, "rgba(0,0,0,.32)"); r.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
  }, []);
  return <mesh name="shadow" rotation-x={-Math.PI / 2} position-y={-.6}><planeGeometry args={[1.5, .95]} /><meshBasicMaterial map={tex} transparent depthWrite={false} /></mesh>;
}

function Rig({ loaded }: { loaded: Record<BagId, boolean> }) {
  const { bag } = useBag();
  const outer = useRef<THREE.Group>(null!), tilt = useRef<THREE.Group>(null!), spin = useRef<THREE.Group>(null!), shadow = useRef<THREE.Group>(null!);
  const cur = useRef<Frame>({ yaw: -120, pitch: 16, dist: 4.4, x: 0, y: 0 });
  const swap = useRef({ shown: "arch" as BagId, extra: 0 });
  const [shown, setShown] = useState<BagId>("arch");
  const { camera, size } = useThree();
  const v = useMemo(() => new THREE.Vector3(), []), focus = useMemo(() => new THREE.Vector3(), []), e = useMemo(() => new THREE.Euler(), []);
  const narrow = size.width < 820;
  const fr = useMemo(() => frames(narrow), [narrow]);
  const anchors = useRef<HTMLElement[]>([]);
  useEffect(() => { anchors.current = [...document.querySelectorAll<HTMLElement>("[data-shot]")]; }, []);

  useFrame((st, dtRaw) => {
    const dt = Math.min(dtRaw, .05), t = st.clock.elapsedTime;
    // scroll position -> blend between neighbouring shots
    const mid = size.height / 2, list = anchors.current.map((el) => { const r = el.getBoundingClientRect(); return { k: el.dataset.shot!, c: r.top + Math.min(r.height, size.height) / 2 }; });
    let a = list[0], b = list[0];
    for (const l of list) { if (l.c <= mid + 1) a = l; }
    b = list[list.indexOf(a) + 1] ?? a;
    let k = a && b !== a ? clamp((mid - a.c) / (b.c - a.c), 0, 1) : 0; k = k * k * (3 - 2 * k);
    const A = fr[a?.k ?? "hero"](), B = fr[b?.k ?? "hero"]();
    if (rig.spin && !rig.dragging && a?.k === "explore" && k < .3) rig.explore.yaw += dt * 22;
    const mix = (p: number, q: number) => p + (q - p) * k;
    let yB = B.yaw; while (yB - A.yaw > 180) yB -= 360; while (yB - A.yaw < -180) yB += 360;
    const T: Frame = { yaw: mix(A.yaw, yB), pitch: mix(A.pitch, B.pitch), dist: mix(A.dist, B.dist), x: mix(A.x, B.x), y: mix(A.y, B.y) };
    // bag switch: spin away, swap at the turn, settle
    const s = swap.current;
    if (bag !== s.shown && loaded[bag]) { s.shown = bag; s.extra = rig.reduced ? 0 : 200; setShown(bag); }
    s.extra = THREE.MathUtils.damp(s.extra, 0, 3.2, dt);
    // damped follow
    const c = cur.current, L = rig.reduced ? 60 : rig.dragging ? 16 : 4.2;
    let ty = T.yaw; while (ty - c.yaw > 180) ty -= 360; while (ty - c.yaw < -180) ty += 360;
    c.yaw = THREE.MathUtils.damp(c.yaw, ty, L, dt);
    (["pitch", "dist", "x", "y"] as const).forEach((n) => { c[n] = THREE.MathUtils.damp(c[n], T[n], L, dt); });
    // keep the whole bag in view on tall screens
    const half = Math.tan(FOV / 2 * D2R), aspect = size.width / size.height;
    const fit = Math.max(1, 1.13 / (2 * half * aspect) / 2.75), dist = c.dist * fit;
    const visH = 2 * half * dist;
    camera.position.set(0, 0, dist); camera.lookAt(0, 0, 0);
    const heroNess = a?.k === "hero" ? 1 - k : 0;
    const bob = rig.reduced ? 0 : Math.sin(t * .9) * .012 * heroNess;
    // pull the selected detail towards the middle of the free space
    const fA = A.focus ?? ZERO, fB = B.focus ?? ZERO;
    focus.x = THREE.MathUtils.damp(focus.x, mix(fA[0], fB[0]), L, dt); focus.y = THREE.MathUtils.damp(focus.y, mix(fA[1], fB[1]), L, dt); focus.z = THREE.MathUtils.damp(focus.z, mix(fA[2], fB[2]), L, dt);
    v.copy(focus).applyEuler(e.set(0, c.yaw * D2R, 0)).applyEuler(e.set(c.pitch * D2R, 0, 0));
    outer.current.position.set(c.x * visH * aspect - v.x * .45, c.y * visH + bob - v.y * .75, 0);
    tilt.current.rotation.x = c.pitch * D2R;
    spin.current.rotation.y = (c.yaw + s.extra + (rig.reduced ? 0 : Math.sin(t * .35) * 5 * heroNess)) * D2R;
    shadow.current.visible = c.pitch > -2 && c.pitch < 40;
    // hotspot dots follow the bag
    outer.current.updateMatrixWorld(true);
    for (const h of rig.hotspots) {
      v.set(...h.p); spin.current.localToWorld(v); const depth = v.z; v.project(camera);
      h.el.style.transform = `translate3d(${(v.x * .5 + .5) * size.width}px,${(-v.y * .5 + .5) * size.height}px,0)`;
      const on = depth > .03; h.el.style.opacity = on ? "1" : "0"; h.el.style.pointerEvents = on ? "auto" : "none";
    }
  });
  return (
    <group ref={outer}>
      <group ref={tilt}>
        <group ref={spin}>{Object.entries(loaded).map(([id, ok]) => ok && <Bag key={id} id={id as BagId} visible={shown === id && loaded[bag]} onReady={noop} />)}</group>
        <group ref={shadow}><Shadow /></group>
      </group>
    </group>
  );
}
const noop = () => {};

function Loader({ id, onReady }: { id: BagId; onReady: (b: BagId) => void }) {
  useGLTF(PRODUCTS[id].model, false, true);
  useEffect(() => onReady(id), [id, onReady]);
  return null;
}

/** Tries a dropped download again before giving up. */
function Retry({ id, onReady, onFail }: { id: BagId; onReady: (b: BagId) => void; onFail: () => void }) {
  const [n, setN] = useState(0);
  const fail = () => { if (n >= 4) return onFail(); setTimeout(() => { useGLTF.clear(PRODUCTS[id].model); setN(n + 1); }, 1500 * (n + 1)); };
  return <Guard key={n} onFail={fail}><Suspense fallback={null}><Loader id={id} onReady={onReady} /></Suspense></Guard>;
}

class Guard extends Component<{ children: ReactNode; onFail: () => void }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  componentDidCatch() { this.props.onFail(); }
  render() { return this.state.bad ? null : this.props.children; }
}

function hasWebGL() { try { return !!document.createElement("canvas").getContext("webgl2"); } catch { return false; } }

export default function Stage({ onReady }: { onReady: () => void }) {
  const { bag, product } = useBag();
  const [loaded, setLoaded] = useState<Record<BagId, boolean>>({ arch: false, peak: false });
  const [second, setSecond] = useState(false);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState(true);
  const first = useRef<BagId>(bag);
  const ready = useMemo(() => (b: BagId) => { setLoaded((l) => ({ ...l, [b]: true })); }, []);
  const any = loaded.arch || loaded.peak;
  useEffect(() => { if (!hasWebGL()) setFailed(true); rig.reduced = matchMedia("(prefers-reduced-motion: reduce)").matches; }, []);
  useEffect(() => { if (any || failed) { onReady(); const t = setTimeout(() => setSecond(true), 1200); return () => clearTimeout(t); } }, [any, failed, onReady]);
  // both bags are in, so fetch the photos further down before anyone scrolls to them
  const all = loaded.arch && loaded.peak;
  useEffect(() => { if (all) document.querySelectorAll<HTMLImageElement>("main img[loading=lazy]").forEach((i) => { i.loading = "eager"; }); }, [all]);
  // stop drawing while photo sections cover the stage
  useEffect(() => {
    const seen = new Set<Element>();
    const io = new IntersectionObserver((es) => { es.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target))); setActive(seen.size > 0); });
    document.querySelectorAll("[data-stage]").forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);
  const fail = useMemo(() => () => setFailed(true), []);
  if (failed) return (
    <div className="stage-fallback" role="img" aria-label={`${product.name} front view photo`}>
      <img src={product.poster} alt="" /><p className="glass">3D is not available on this device, so you are seeing a still picture.</p>
    </div>
  );
  return (
    <Guard onFail={fail}>
      <Canvas aria-hidden className="!absolute inset-0" dpr={[1, 1.5]} frameloop={active ? "always" : "never"} camera={{ fov: FOV, near: .05, far: 30, position: [0, 0, 4] }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }} onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.2; }}>
        <Retry id={first.current} onReady={ready} onFail={fail} />
        {(second || bag !== first.current) && <Retry id={first.current === "arch" ? "peak" : "arch"} onReady={ready} onFail={fail} />}
        <directionalLight position={[-2.2, 2.6, 3]} intensity={1.5} color="#fff1e2" />
        <directionalLight position={[3, 1.5, -2]} intensity={1.6} color="#ffb27a" />
        <Environment frames={1} resolution={128}>
          <color attach="background" args={["#1b2a23"]} />
          <Lightformer form="rect" intensity={3.2} position={[-3, 2.4, 3]} scale={[3, 4, 1]} color="#fff4e6" />
          <Lightformer form="rect" intensity={1.6} position={[3.4, .5, 2]} scale={[1.2, 5, 1]} color="#dff3e6" />
          <Lightformer form="rect" intensity={2.4} position={[0, 4, -1]} rotation-x={Math.PI / 2} scale={[5, 3, 1]} color="#ffd9b8" />
          <Lightformer form="rect" intensity={1.2} position={[0, 0, -4]} scale={[6, 3, 1]} color="#8fb5a0" />
        </Environment>
        <Rig loaded={loaded} />
      </Canvas>
      {!loaded[bag] && any && <div className="stage-wait" key={bag}><img src={`${BASE}/images/studio/${bag}-cut.webp`} alt="" /><p className="glass">Getting the 3D view</p></div>}
    </Guard>
  );
}
