// 开发模式（astro dev）：content/ 里的正文、译文和博客数据由 lib/ 用 readFileSync 读一次后留在内存里，Vite 不知道它们变了。这里监视 content/，有改动就让服务端代码重新加载，并刷新打开的页面。构建时不起作用。
import { sep } from 'node:path';
import { CONTENT } from '../lib/paths.mjs';

const watchContent = {
  name: 'homepage/reload-content',
  apply: 'serve',
  configureServer(server) {
    let timer;
    const reload = () => {
      for (const env of Object.values(server.environments)) {
        env.moduleGraph.invalidateAll();
        env.hot.send({ type: 'full-reload', path: '*' });
      }
    };
    server.watcher.add(CONTENT);
    server.watcher.on('all', (_, file) => {
      if (!file.startsWith(CONTENT + sep)) return;
      clearTimeout(timer);
      timer = setTimeout(reload, 80); // i18n:extract 一次写很多个文件，合成一次刷新
    });
  },
};

export default function reload() {
  return {
    name: 'homepage/reload',
    hooks: { 'astro:config:setup': ({ command, updateConfig }) => { if (command === 'dev') updateConfig({ vite: { plugins: [watchContent] } }); } },
  };
}
