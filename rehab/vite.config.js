import { defineConfig } from 'vite';

// 静态站点：默认部署在域名根路径；如部署到子路径，可通过 VITE_BASE=/子路径/ 构建。
export default defineConfig({
  base: process.env.VITE_BASE || '/',
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
  },
});
