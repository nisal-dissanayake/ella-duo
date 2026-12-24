"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { PRODUCTS, type BagId, type Product } from "@/data/products";
import { rig } from "./rig";

const Ctx = createContext<{ bag: BagId; product: Product; setBag: (b: BagId) => void }>(null!);
export const useBag = () => useContext(Ctx);

export function BagProvider({ children }: { children: React.ReactNode }) {
  const [bag, set] = useState<BagId>("arch");
  const setBag = useCallback((b: BagId) => {
    set(b); rig.bag = b; rig.feature = null;
    document.documentElement.dataset.bag = b;
    const u = new URL(location.href); u.searchParams.set("bag", b); history.replaceState(null, "", u);
  }, []);
  useEffect(() => { if (new URLSearchParams(location.search).get("bag") === "peak") setBag("peak"); }, [setBag]);
  const v = useMemo(() => ({ bag, product: PRODUCTS[bag], setBag }), [bag, setBag]);
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>;
}
