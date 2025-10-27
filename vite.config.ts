import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const appHostname = process.env.VITE_APP_HOSTNAME || 'localhost';

  return {
    server: {
      host: "::",
      port: 8080,
      strictPort: true,
      origin: `https://${appHostname}`,
      allowedHosts: [appHostname],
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
      },
    },
  build: {
    // Оптимизация для production
    target: 'es2018',
    minify: 'esbuild',
    cssMinify: true,
    sourcemap: mode === 'development',

    // Разделение кода на чанки для оптимального кеширования
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          // React и React DOM - редко меняются, кешируются долго
          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) {
            return 'react-vendor';
          }

          // TanStack Query - редко меняется
          if (id.includes('node_modules/@tanstack/react-query')) {
            return 'react-query-vendor';
          }

          // Supabase - редко меняется
          if (id.includes('node_modules/@supabase')) {
            return 'supabase-vendor';
          }

          // shadcn/ui компоненты и зависимости (radix-ui)
          if (id.includes('node_modules/@radix-ui') ||
              id.includes('node_modules/class-variance-authority') ||
              id.includes('node_modules/clsx') ||
              id.includes('node_modules/tailwind-merge')) {
            return 'ui-vendor';
          }

          // React Router
          if (id.includes('node_modules/react-router')) {
            return 'router-vendor';
          }

          // Остальные node_modules
          if (id.includes('node_modules')) {
            return 'vendor';
          }
        },
        // Оптимизация имён чанков
        chunkFileNames: 'assets/[name]-[hash].js',
        entryFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]',
      },
    },

    // Увеличиваем лимит предупреждения о размере чанка
    chunkSizeWarningLimit: 1000,
  },
}});
