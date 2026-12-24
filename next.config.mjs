/** Static export: `npm run build` writes a plain site to /out that any host can serve. */
export default { output: "export", basePath: process.env.NEXT_PUBLIC_BASE || undefined, images: { unoptimized: true }, reactStrictMode: false, devIndicators: false, agentRules: false, turbopack: { root: import.meta.dirname } };
