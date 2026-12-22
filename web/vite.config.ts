import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: 'dist',
    chunkSizeWarningLimit: 2200,
    rollupOptions: {
      output: {
        // 精细化分包：将核心框架、ECharts、矢量地图与 1.8MB 知识底座拆为独立缓存块，大幅提升首屏与更新速度
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('echarts') || id.includes('zrender')) return 'vendor-echarts';
            if (id.includes('world-atlas') || id.includes('topojson')) return 'vendor-geo';
            if (id.includes('lucide-react')) return 'vendor-icons';
            if (id.includes('react')) return 'vendor-react';
            return 'vendor-misc';
          }
          if (id.includes('src/data/database.json')) return 'data-core-db';
        },
      },
    },
  },
});
