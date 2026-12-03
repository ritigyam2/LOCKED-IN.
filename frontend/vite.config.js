import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

function jfifMimePlugin() {
  const middleware = (req, res, next) => {
    if (req.url && req.url.split('?')[0].toLowerCase().endsWith('.jfif')) {
      res.setHeader('Content-Type', 'image/jpeg');
    }
    next();
  };
  return {
    name: 'jfif-mime-header',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}

export default defineConfig({
  plugins: [react(), jfifMimePlugin()],
  server: {
    fs: {
      allow: ['..'],
    },
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3001',
        changeOrigin: true,
      },
    },
  },
});
