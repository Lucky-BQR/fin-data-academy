import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// 仅在生产构建环境注册离线 PWA Service Worker，避免干扰本地 Vite 热更新
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // 忽略本地 file:// 或不支持 SW 的环境错误
    });
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
