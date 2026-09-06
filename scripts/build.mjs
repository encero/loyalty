import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import sharp from "sharp";
for (const size of [180, 192, 512])
  await sharp("public/icon.svg")
    .resize(size, size)
    .png()
    .toFile(
      size === 180 ? "public/apple-touch-icon.png" : `public/icon-${size}.png`,
    );
execFileSync("npx", ["vite", "build"], { stdio: "inherit" });
const files = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((f) =>
    f.isDirectory() ? files(`${dir}/${f.name}`) : [`${dir}/${f.name}`],
  );
const assets = files("dist").map((f) => "/" + f.slice(5));
const version = createHash("sha256")
  .update(
    assets
      .map((f) => readFileSync("dist" + f))
      .reduce((a, b) => Buffer.concat([a, b]), Buffer.alloc(0)),
  )
  .digest("hex")
  .slice(0, 16);
writeFileSync(
  "dist/sw.js",
  `const CACHE='pocket-${version}';const ASSETS=${JSON.stringify(["/", ...assets])};
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('pocket-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{if(e.data==='ACTIVATE')self.skipWaiting();});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==self.location.origin||u.pathname.startsWith('/api/'))return;e.respondWith(caches.open(CACHE).then(async c=>{if(e.request.mode==='navigate')return (await c.match('/index.html'))||fetch(e.request);return (await c.match(e.request))||fetch(e.request);}));});`,
);
