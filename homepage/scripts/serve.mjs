// 本地预览 homepage/dist/：按 CDN 回源规则（scripts/deploy-cdn/deploy-cdn.mjs 的 REWRITE_RULES）把地址映射到文件。
// 以 / 结尾的地址读 <路径>/index.html，不带扩展名的地址（最后一段没有点号）读 <路径>/index.html，其他读同名文件；/en/… 和线上一样当成根目录。
// 找不到时返回根目录的 404.html，状态码 404（线上 bucket 的 404 页面也是它）。只用于本地预览。
// 运行：pnpm preview（先 pnpm build），端口读 PORT，默认 4322；HOST 指定监听的地址（比如 0.0.0.0 让别的机器访问），默认和 Node 一样监听所有地址。
import { createServer } from 'node:http';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { pipeline } from 'node:stream';
import { extname, join, normalize } from 'node:path';
import { DIST } from '../src/lib/paths.mjs';

const port = Number(process.env.PORT || 4322);
const host = process.env.HOST || undefined;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.xml': 'application/xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8' };

// 和线上一样让浏览器缓存打包出来的资源（/_astro/ 下的文件名带内容哈希，线上 CDN 缓存 30 天）：不缓存的话每次切换页面都重新下载字体，文字会先用备用字体显示再换掉，看起来像抖了一下。页面本身不缓存，重新构建后刷新就能看到
const cacheOf = (path) => (path.startsWith('/_astro/') ? 'public, max-age=31536000, immutable' : 'no-cache');

// Native video players seek by requesting individual byte ranges.
function serveVideo(req, res, file) {
  const { size } = statSync(file);
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  const partial = req.method === 'GET' && range && (range[1] || range[2]);
  let start = 0;
  let end = size - 1;
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Content-Type', 'video/mp4');
  if (partial) {
    start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    if (range[1] && range[2]) end = Math.min(end, Number(range[2]));
    if (start > end) {
      res.writeHead(416, { 'Content-Range': `bytes */${size}` });
      return res.end();
    }
    res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`);
  }
  res.writeHead(partial ? 206 : 200, { 'Content-Length': end - start + 1 });
  if (req.method === 'HEAD') return res.end();
  pipeline(createReadStream(file, { start, end }), res, err => {
    if (err && !res.destroyed) res.destroy(err);
  });
}

createServer((req, res) => {
  let path = normalize(decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
  path = path.replace(/^\/en(\/|$)/, '/');
  const last = path.slice(path.lastIndexOf('/') + 1);
  const file = join(DIST, path.endsWith('/') ? path + 'index.html' : last.includes('.') ? path : path + '/index.html');
  if (file.startsWith(DIST) && existsSync(file) && statSync(file).isFile()) {
    if (extname(file) === '.mp4') return serveVideo(req, res, file);
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream', 'cache-control': cacheOf(path) });
    return res.end(readFileSync(file));
  }
  const notFound = join(DIST, '404.html');
  res.writeHead(404, { 'content-type': TYPES['.html'] });
  res.end(existsSync(notFound) ? readFileSync(notFound) : 'Not found');
}).listen(port, host, () => console.log(`官网预览：http://${host && host !== '0.0.0.0' ? host : 'localhost'}:${port}/`));
