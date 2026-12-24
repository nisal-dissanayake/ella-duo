import type { Metadata, Viewport } from "next";
import { Barlow, Big_Shoulders } from "next/font/google";
import "./globals.css";
const display = Big_Shoulders({ subsets: ["latin"], weight: ["600", "800"], variable: "--f-display", display: "swap" });
const body = Barlow({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--f-body", display: "swap" });
const description = "ARCH carries your weekdays. PEAK carries your weekends. Explore both Ceylon Ella Co. backpacks in 3D.";
export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: "ARCH & PEAK | The Ella Duo by Ceylon Ella Co.", description,
  openGraph: { title: "The Duo for your double life", description, images: ["/og.jpg"], type: "website" },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#0e1b16" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={`${display.variable} ${body.variable}`} data-bag="arch"><body>{children}</body></html>;
}
