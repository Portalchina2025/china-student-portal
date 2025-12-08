/**
 * Sentry/GlitchTip integration
 * Отслеживание ошибок в production
 *
 * GlitchTip совместим с Sentry SDK
 *
 * TODO: Установить пакет:
 * npm install --save @sentry/react
 */

// import * as Sentry from '@sentry/react';

export function initSentry() {
  // После установки @sentry/react раскомментировать:
  /*
  if (import.meta.env.PROD) {
    Sentry.init({
      dsn: import.meta.env.VITE_SENTRY_DSN,
      environment: import.meta.env.MODE,

      // Интеграции
      integrations: [
        // React Router integration
        Sentry.browserTracingIntegration(),
        Sentry.replayIntegration(),
      ],

      // Performance Monitoring
      tracesSampleRate: 0.1, // 10% запросов

      // Session Replay
      replaysSessionSampleRate: 0.1, // 10% сессий
      replaysOnErrorSampleRate: 1.0, // 100% ошибочных сессий

      // Фильтры
      beforeSend(event) {
        // Не отправляем в dev режиме
        if (import.meta.env.DEV) {
          return null;
        }
        return event;
      },

      // Игнорируем некоторые ошибки
      ignoreErrors: [
        // Browser extensions
        'top.GLOBALS',
        // Random plugins/extensions
        'originalCreateNotification',
        'canvas.contentDocument',
        'MyApp_RemoveAllHighlights',
        // Facebook
        'fb_xd_fragment',
        // Network errors
        'NetworkError',
        'Network request failed',
      ],
    });
  }
  */

  console.log('[Sentry] Waiting for @sentry/react package installation');
}

// Экспорт для использования в других местах
export default initSentry;
