# ARCH & PEAK, The Ella Duo

**Live:** https://nisal-dissanayake.github.io/ella-duo/

**Demo without internet:** double-click `START-DEMO.bat`. It opens http://localhost:4173. Keep the black window open. The first time on a new computer, run `npm install` once.

**Change something**
- Text, features, sizes: `src/data/products.ts`. Then run `npm run build`.
- Sizes: find `dims: dims({})` for each bag and add the measured values, for example `dims({ h: "44 cm", w: "30 cm" })`.
- Prices: `price` of each bag and `DUO_PRICE`, in the same file.

**Update the live site:** push to `main`. GitHub Actions builds it and puts it online in a few minutes.

**Live tracker:** the page is in `public/track/` and opens at `/track/`. Its server code is `tracker-server/Code.gs` (Google Apps Script). After changing it, run `node tracker-server/test.js`. Put the server's address in `public/track/config.js`. Never put the owner PIN in this repository, because everyone can see it.

**Edit live:** `npm install`, then `npm run dev`.

Built with Next.js, TypeScript, Tailwind, Three.js, React Three Fiber, Drei, GSAP, Framer Motion and Lucide.
See `PRODUCT-SPEC.md` for what is confirmed and `ASSETS.md` for where each picture came from.
