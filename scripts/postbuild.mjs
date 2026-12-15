/**
 * 构建后处理（npm run build 的最后一步）：
 * 1. 删除 VitePress 默认主题带出的 Inter / 历史中文字体文件与 @font-face / font preload
 * 2. 生成纯静态入口页 dist/index.html（内联关键 CSS，不加载 VitePress JS/CSS）
 * 3. 生成 sw.js：预缓存全部 HTML 路由、JS/CSS 与首屏关键图，站内跳转与二次访问走本地缓存
 */
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'docs', '.vitepress', 'dist')
const site = JSON.parse(fs.readFileSync(path.join(root, 'site.config.json'), 'utf-8'))

const BASE = (process.env.BLOG_BASE || '/').replace(/\/+$/, '/')
const baseNoSlash = BASE === '/' ? '' : BASE.replace(/\/$/, '')
const url = (p) => `${baseNoSlash}${p}`

const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const walk = (dir, out = []) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name)
    if (e.isDirectory()) walk(full, out)
    else out.push(full)
  }
  return out
}

/* ---------- 1. 清理字体与 VitePress 的字体预加载 ---------- */

let removedFonts = 0
let strippedCss = 0
let strippedHtml = 0

// 原图只作构建输入，不再随站点发布（页面全部走 /photos/opt/ 下的 AVIF / WebP）
const photosDir = path.join(dist, 'photos')
let removedOriginals = 0
let removedOriginalBytes = 0
if (fs.existsSync(photosDir)) {
  for (const e of fs.readdirSync(photosDir, { withFileTypes: true })) {
    if (e.isFile() && /\.(jpe?g|png)$/i.test(e.name)) {
      const full = path.join(photosDir, e.name)
      removedOriginalBytes += fs.statSync(full).size
      fs.rmSync(full)
      removedOriginals += 1
    }
  }
}

for (const full of walk(dist)) {
  const rel = path.relative(dist, full).split(path.sep).join('/')
  if (/\.(woff2?|ttf|otf)$/i.test(rel)) {
    fs.rmSync(full)
    removedFonts += 1
    continue
  }
  if (rel.startsWith('assets/') && rel.endsWith('.css')) {
    const css = fs.readFileSync(full, 'utf-8')
    const next = css.replace(/@font-face\s*\{[^{}]*\}/g, '')
    if (next !== css) {
      fs.writeFileSync(full, next, 'utf-8')
      strippedCss += 1
    }
    continue
  }
  if (rel.endsWith('.html') && rel !== 'index.html') {
    const html = fs.readFileSync(full, 'utf-8')
    const next = html
      .replace(/<link\b[^>]*\bas="font"[^>]*>/g, '')
      .replace(/<link\b[^>]*\bhref="[^"]*\.(?:woff2?|ttf|otf)"[^>]*>/g, '')
    if (next !== html) {
      fs.writeFileSync(full, next, 'utf-8')
      strippedHtml += 1
    }
  }
}

/* ---------- 2. 纯静态入口页 ---------- */

const splashCss = `
*,*::before,*::after{box-sizing:border-box}
:root{
  --font-serif:Georgia,"Songti SC","STSong","SimSun","NSimSun","Source Han Serif SC","Noto Serif CJK SC","Times New Roman",serif;
  --vp-font-family-base:-apple-system,BlinkMacSystemFont,"PingFang SC","Hiragino Sans GB","Noto Sans SC","Segoe UI","Helvetica Neue",sans-serif;
  --ease:cubic-bezier(.25,.1,.25,1);
  --ease-out:cubic-bezier(.16,1,.3,1);
}
html,body{margin:0;overflow:hidden;background:#141312;height:100%}
body{font-family:var(--vp-font-family-base);color:#faf9f6;-webkit-font-smoothing:antialiased}
picture{display:contents}
a{color:inherit}
.splash{position:relative;width:100%;height:100vh;height:100svh;overflow:hidden;background:#181614;color:#faf9f6}
.splash-stage{position:absolute;inset:0;display:block;text-decoration:none;cursor:pointer}
.splash-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform:scale(1.015);transition:transform 2.4s var(--ease-out)}
.splash:hover .splash-bg{transform:scale(1.045)}
.splash-veil{position:absolute;inset:0;pointer-events:none;background:linear-gradient(180deg,rgba(16,14,12,.42) 0%,rgba(16,14,12,.04) 24%,rgba(16,14,12,0) 52%),linear-gradient(14deg,rgba(16,14,12,.68) 0%,rgba(16,14,12,.36) 34%,rgba(16,14,12,.04) 64%,rgba(16,14,12,0) 80%)}
.splash-nav{position:absolute;top:0;left:0;right:0;z-index:4;display:flex;align-items:center;justify-content:space-between;padding:26px 6vw}
.splash-brand{display:inline-flex;align-items:center;gap:9px;font-family:var(--font-serif);font-size:15px;font-weight:500;letter-spacing:.08em;color:rgba(250,249,246,.94);text-decoration:none}
.splash-brand img{border-radius:4px}
.splash-links{display:flex;align-items:center;gap:26px}
.splash-links a{font-size:13px;font-weight:400;letter-spacing:.08em;color:rgba(250,249,246,.84);text-decoration:none;transition:color .25s var(--ease)}
.splash-links a:hover{color:#fff}
.splash-copy{position:absolute;left:6vw;bottom:11vh;z-index:4;display:flex;flex-direction:column;align-items:flex-start;max-width:min(560px,86vw)}
.splash-mark{margin:0;font-family:var(--font-serif);font-size:clamp(38px,4.6vw,60px);font-weight:500;letter-spacing:.06em;line-height:1.08;color:#faf9f6;text-shadow:0 1px 18px rgba(0,0,0,.24)}
.splash-seal{display:inline-block;margin-left:.48em;font-family:var(--vp-font-family-base);font-size:.34em;font-weight:400;letter-spacing:.16em;color:rgba(250,249,246,.68);vertical-align:baseline}
.splash-tag{margin:16px 0 0;font-size:14px;font-weight:400;letter-spacing:.12em;line-height:1.6;color:rgba(250,249,246,.86);text-shadow:0 1px 12px rgba(0,0,0,.28)}
.splash-enter{display:inline-flex;align-items:center;gap:10px;margin-top:28px;padding-bottom:6px;border-bottom:1px solid rgba(250,249,246,.56);font-size:13.5px;font-weight:400;letter-spacing:.14em;color:#faf9f6;text-decoration:none;transition:border-color .25s var(--ease),color .25s var(--ease),gap .25s var(--ease-out)}
.splash-enter i{font-style:normal;transition:transform .25s var(--ease-out)}
.splash-enter:hover{border-color:#faf9f6;color:#fff;gap:14px}
.splash-enter:hover i{transform:translateX(3px)}
@media(max-width:720px){
  .splash-nav{padding:20px 22px}
  .splash-links{gap:16px}
  .splash-copy{left:22px;bottom:10vh}
  .splash-bg{object-position:62% center}
}
@media(prefers-reduced-motion:reduce){.splash-bg{transition:none}}
`

const splashHtml = `<!doctype html>
<html lang="${esc(site.lang || 'zh-CN')}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(site.title || '川屹C/Y')}</title>
<meta name="description" content="${esc(site.description || '')}">
<meta name="theme-color" content="#141312">
<link rel="icon" type="image/svg+xml" href="${url('/favicon.svg')}">
<link rel="canonical" href="${esc((site.url || 'https://ballonecuan.com').replace(/\/+$/, ''))}/">
<link rel="preload" as="image" type="image/avif" href="${url('/photos/opt/splash-1440.avif')}" imagesrcset="${url('/photos/opt/splash-960.avif')} 960w, ${url('/photos/opt/splash-1440.avif')} 1440w" imagesizes="100vw" fetchpriority="high">
<link rel="prefetch" href="${url('/home')}" as="document">
<style>${splashCss}</style>
</head>
<body>
<div class="splash">
  <a class="splash-stage" href="${url('/home')}" aria-label="进入 ${esc(site.title || '川屹C/Y')}">
    <picture>
      <source type="image/avif" srcset="${url('/photos/opt/splash-960.avif')} 960w, ${url('/photos/opt/splash-1440.avif')} 1440w" sizes="100vw">
      <img class="splash-bg" src="${url('/photos/opt/splash-1440.webp')}" srcset="${url('/photos/opt/splash-960.webp')} 960w, ${url('/photos/opt/splash-1440.webp')} 1440w" sizes="100vw" alt="" fetchpriority="high" decoding="async">
    </picture>
    <span class="splash-veil" aria-hidden="true"></span>
  </a>

  <header class="splash-nav" aria-label="快捷导航">
    <a class="splash-brand" href="${url('/home')}">
      <img src="${url('/favicon.svg')}" alt="" width="20" height="20">
      <span>川屹</span>
    </a>
    <nav class="splash-links">
      <a href="${url('/journal/')}">日志</a>
      <a href="${url('/images/')}">影像</a>
      <a href="${url('/works')}">作品</a>
      <a href="${url('/music/')}">音乐</a>
      <a href="${url('/about')}">简介</a>
    </nav>
  </header>

  <div class="splash-copy">
    <h1 class="splash-mark">川屹<span class="splash-seal">C/Y</span></h1>
    <p class="splash-tag">川流不息 · 屹立不倒</p>
    <a class="splash-enter" href="${url('/home')}">寻迹进入 <i aria-hidden="true">→</i></a>
  </div>
</div>
<script>
(function () {
  var base = ${JSON.stringify(BASE)};
  function boot() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register(base + 'sw.js', { scope: base }).catch(function () {});
      // 页面加载完成并空闲后，再让 SW 按 480 → 960 → 1440 在后台预热相册图，不抢首屏带宽
      navigator.serviceWorker.ready.then(function (reg) {
        if (!reg || !reg.active) return;
        function canWarm() {
          try {
            var c = navigator.connection;
            if (!c) return true;
            if (c.saveData) return false;
            if (c.effectiveType === 'slow-2g' || c.effectiveType === '2g') return false;
            var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
            if (nav && (nav.responseStart > 2500 || nav.duration > 5000)) return false;
            return true;
          } catch (e) { return true; }
        }
        function go() {
          setTimeout(function () {
            if (canWarm()) reg.active.postMessage({ type: 'warm' });
          }, 1200);
        }
        if (document.readyState === 'complete') go();
        else window.addEventListener('load', go, { once: true });
      }).catch(function () {});
    }
    // Service Worker 不可用 / 尚未接管时，也先把首页文档与样式脚本拉进浏览器缓存
    if (!('serviceWorker' in navigator)) {
      var l = document.createElement('link');
      l.rel = 'prefetch'; l.href = base + 'home'; l.as = 'document';
      document.head.appendChild(l);
    }
  }
  // 尽早注册：点击进入首页时缓存通常已经就绪
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
</script>
</body>
</html>
`

// 先把 dist/index.html 换成静态入口（预缓存清单里也是这份）
fs.writeFileSync(path.join(dist, 'index.html'), splashHtml, 'utf-8')

/* ---------- 3. 生成 sw.js ---------- */

const htmlRoutes = walk(dist)
  .filter((f) => f.endsWith('.html'))
  .map((f) => path.relative(dist, f).split(path.sep).join('/'))
  .filter((rel) => rel !== '404.html')
  .map((rel) => {
    if (rel === 'index.html') return url('/')
    if (rel.endsWith('/index.html')) return url('/' + rel.slice(0, -'index.html'.length))
    return url('/' + rel.replace(/\.html$/, ''))
  })

const assetFiles = walk(path.join(dist, 'assets'))
  .filter((f) => /\.(js|css)$/i.test(f))
  .map((f) => url('/' + path.relative(dist, f).split(path.sep).join('/')))

const rootCss = fs
  .readdirSync(dist)
  .filter((f) => f.endsWith('.css'))
  .map((f) => url('/' + f))

const keyPhotos = [
  '/photos/opt/splash-960.avif',
  '/photos/opt/splash-1440.avif',
  '/photos/opt/splash-960.webp',
  '/photos/opt/splash-1440.webp',
  '/photos/opt/hero-960.avif',
  '/photos/opt/hero-1440.avif',
  '/photos/opt/hero-960.webp',
  '/photos/opt/hero-1440.webp',
  '/favicon.svg'
]
  .filter((p) => fs.existsSync(path.join(dist, p.replace(/^\//, ''))))
  .map((p) => url(p))

const precache = [...new Set([...htmlRoutes, ...assetFiles, ...rootCss, ...keyPhotos])]

// 首屏空闲后由页面触发：按 480 → 960 → 1440 的顺序在后台把 AVIF 相册预热进缓存
// （不阻塞 SW 安装与首屏；全部命中缓存后几乎零开销）
const warmPhotos = walk(path.join(dist, 'photos', 'opt'))
  .filter((f) => f.endsWith('.avif'))
  .map((f) => ({ rel: path.relative(dist, f).split(path.sep).join('/'), width: Number((f.match(/-(\d+)\.avif$/) || [])[1] || 0) }))
  .sort((a, b) => a.width - b.width || a.rel.localeCompare(b.rel))
  .map((x) => url('/' + x.rel))

// 用内容哈希做缓存版本：任何页面 / 脚本 / 样式 / 首图变更都会触发新缓存
const hash = crypto.createHash('sha1')
for (const u of precache) {
  const rel = u.slice(baseNoSlash.length).replace(/^\//, '')
  const full = path.join(dist, rel || 'index.html')
  try {
    hash.update(u)
    hash.update(fs.readFileSync(full))
  } catch {
    hash.update(u)
  }
}
const version = hash.digest('hex').slice(0, 12)

const sw = `/* 自动生成：scripts/postbuild.mjs */
const VERSION = ${JSON.stringify(version)};
const CACHE = 'blog-' + VERSION;
const BASE = ${JSON.stringify(BASE)};
const PRECACHE = ${JSON.stringify(precache)};
const WARM = ${JSON.stringify(warmPhotos)};

async function fetchWithTimeout(url, options, ms) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), ms);
  try {
    return await fetch(url, Object.assign({}, options, { signal: ctl.signal }));
  } finally {
    clearTimeout(timer);
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.allSettled(PRECACHE.map(async (u) => {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          // 慢网/丢包时不能因为个别资源挂起而卡住整个 SW 安装
          const res = await fetchWithTimeout(u, { cache: 'reload' }, attempt === 0 ? 9000 : 7000);
          if (res && res.ok) {
            await cache.put(u, res.clone());
            return;
          }
        } catch (e) {}
      }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    const own = keys.filter((k) => k.indexOf('blog-') === 0);
    // 保留当前缓存和上一个版本：已打开的旧页面仍在按需加载旧哈希资源
    const keep = new Set([CACHE]);
    for (let i = own.length - 1; i >= 0 && keep.size < 2; i--) {
      if (own[i] !== CACHE) keep.add(own[i]);
    }
    await Promise.all(own.filter((k) => !keep.has(k)).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

function navCandidates(url) {
  const p = url.pathname;
  if (p === '/' || p === BASE) return [BASE];
  const out = [p];
  if (p.endsWith('/')) out.push(p.slice(0, -1));
  else out.push(p + '/');
  return out;
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const isNavigation = req.mode === 'navigate' || (req.headers.get('accept') || '').indexOf('text/html') !== -1;

  if (isNavigation) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      for (const p of navCandidates(url)) {
        const hit = await cache.match(url.origin + p, { ignoreSearch: true });
        if (hit) return hit;
      }
      try {
        const res = await fetch(req);
        if (res && res.ok) cache.put(req, res.clone());
        return res;
      } catch (e) {
        const fallback = await cache.match(url.origin + BASE, { ignoreSearch: true });
        if (fallback) return fallback;
        return Response.error();
      }
    })());
    return;
  }

  // 图片 / 脚本 / 样式 / 字体：缓存优先，首次请求后写入缓存
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    let hit = await cache.match(req, { ignoreSearch: true });
    if (!hit) {
      for (const k of await caches.keys()) {
        if (k === CACHE || k.indexOf('blog-') !== 0) continue;
        const old = await caches.open(k);
        hit = await old.match(req, { ignoreSearch: true });
        if (hit) break;
      }
    }
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res && res.ok && (res.type === 'basic' || res.type === 'default')) cache.put(req, res.clone());
      return res;
    } catch (e) {
      return Response.error();
    }
  })());
});

let warming = false;
async function warmPhotos() {
  if (warming) return;
  warming = true;
  try {
    const cache = await caches.open(CACHE);
    let i = 0;
    let failures = 0;
    const worker = async () => {
      while (i < WARM.length && failures < 5) {
        const u = WARM[i++];
        if (await cache.match(u)) continue;
        try {
          const res = await fetchWithTimeout(u, {}, 15000);
          if (res && res.ok) {
            await cache.put(u, res.clone());
            failures = 0;
          } else {
            failures++;
          }
        } catch (e) {
          failures++;
        }
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
  } finally {
    warming = false;
  }
}

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'warm') event.waitUntil(warmPhotos());
});
`

fs.writeFileSync(path.join(dist, 'sw.js'), sw, 'utf-8')

console.log(
  `[postbuild] 静态入口已生成；清理字体 ${removedFonts} 个、原图 ${removedOriginals} 张（${Math.round(removedOriginalBytes / 1048576)}MB），剥离 @font-face ${strippedCss} 个 CSS、${strippedHtml} 个 HTML；预缓存 ${precache.length} 项，版本 ${version}`
)
