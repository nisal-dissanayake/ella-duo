// Serves the finished site in /out on this computer only. `npm start`, or double-click START-DEMO.bat
import { createServer } from "node:http"; import { readFile } from "node:fs/promises"; import { join, normalize, extname, dirname } from "node:path"; import { fileURLToPath } from "node:url"; import { exec } from "node:child_process"; import { gzipSync } from "node:zlib";
const root = join(dirname(fileURLToPath(import.meta.url)), "..", "out"), port = +(process.env.PORT || 4173);
const T = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".webp": "image/webp", ".jpg": "image/jpeg", ".glb": "model/gltf-binary", ".woff2": "font/woff2", ".txt": "text/plain", ".json": "application/json" };
createServer(async (q, r) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  const f = normalize(join(root, p)); if (!f.startsWith(root)) { r.writeHead(403).end(); return; }
  try { let b = await readFile(f); const h = { "content-type": T[extname(f)] || "application/octet-stream", "cache-control": p.startsWith("/_next/") ? "max-age=31536000" : "no-cache" };
    if (/\.(html|js|css|svg|txt)$/.test(f) && /gzip/.test(q.headers["accept-encoding"] || "")) { b = gzipSync(b); h["content-encoding"] = "gzip"; } r.writeHead(200, h).end(b);
  } catch { r.writeHead(404, { "content-type": "text/html" }).end(await readFile(join(root, "404.html")).catch(() => "Not found")); }
}).on("error", (e) => { if (e.code === "EADDRINUSE") { console.log(`Already running: http://localhost:${port}`); open(); } else throw e; })
  .listen(port, "127.0.0.1", () => { console.log(`\n  ARCH & PEAK is ready:  http://localhost:${port}\n  Keep this window open during the demo. Close it to stop.\n`); open(); });
function open() { if (process.argv.includes("--open")) exec(`start "" "http://localhost:${port}"`); }
