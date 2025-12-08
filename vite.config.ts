import react from "@vitejs/plugin-react-swc";
import { componentTagger } from "lovable-tagger";
import path from "path";
import { defineConfig, loadEnv } from "vite";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  // Используем VITE_APP_HOSTNAME из .env или дефолтное значение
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
  };
});
