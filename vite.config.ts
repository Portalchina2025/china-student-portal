import react from "@vitejs/plugin-react-swc";
import { componentTagger } from "lovable-tagger";
import path from "path";
import { defineConfig, loadEnv } from "vite";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const appHostname = env.VITE_APP_HOSTNAME || 'app-dev.portalchina.ru';
  
  return {
    server: {
      host: "::",
      port: 8080,
      strictPort: true,
      allowedHosts: ['app.portalchina.ru', 'app-dev.portalchina.ru', 'localhost'],
      origin: `https://${appHostname}`,
      hmr: {
        host: appHostname,
        clientPort: 443,
        protocol: 'wss',
      },
    },
    plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
        "@app": path.resolve(__dirname, "./src/app"),
        "@processes": path.resolve(__dirname, "./src/processes"),
        "@pages": path.resolve(__dirname, "./src/pages"),
        "@widgets": path.resolve(__dirname, "./src/widgets"),
        "@features": path.resolve(__dirname, "./src/features"),
        "@entities": path.resolve(__dirname, "./src/entities"),
        "@shared": path.resolve(__dirname, "./src/shared"),
      },
    },
    build: {
      target: 'es2018',
      minify: 'esbuild',
      cssMinify: true,
      sourcemap: mode === 'development',

      rollupOptions: {
        output: {
          manualChunks: {
            'vendor': [
              'react',
              'react-dom',
              'react-router-dom',
              '@tanstack/react-query',
              '@supabase/supabase-js',
            ],
          },
          chunkFileNames: 'assets/[name]-[hash].js',
          entryFileNames: 'assets/[name]-[hash].js',
          assetFileNames: 'assets/[name]-[hash].[ext]',
        },
      },

      chunkSizeWarningLimit: 1000,
    },
  };
});
