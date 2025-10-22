/**
 * Unified Logger для приложения
 * - Логирует в консоль (dev)
 * - Сохраняет в БД (error_logs таблица)
 * - Собирает контекст (user, browser, url)
 * - Интегрируется с Sentry (когда подключим)
 */

import { supabase } from '@/integrations/supabase/client';

export type LogLevel = 'info' | 'warning' | 'error' | 'critical';

export type LogSource = 'frontend' | 'edge_function' | 'api';

interface LogOptions {
  level?: LogLevel;
  source?: LogSource;
  componentName?: string;
  additionalData?: Record<string, any>;
  skipDatabase?: boolean; // для info логов можно пропускать БД
}

interface ErrorLogEntry {
  user_id?: string;
  session_id?: string;
  error_level: LogLevel;
  error_message: string;
  error_stack?: string;
  error_type?: string;
  source: LogSource;
  url?: string;
  component_name?: string;
  browser_info?: Record<string, any>;
  device_info?: Record<string, any>;
  additional_data?: Record<string, any>;
}

class Logger {
  private sessionId: string;
  private isDevelopment: boolean;

  constructor() {
    // Генерируем session ID для группировки логов одной сессии
    this.sessionId = this.generateSessionId();
    this.isDevelopment = import.meta.env.DEV;
  }

  private generateSessionId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Собирает контекст браузера и устройства
   */
  private getBrowserInfo() {
    if (typeof window === 'undefined') return null;

    return {
      userAgent: navigator.userAgent,
      language: navigator.language,
      platform: navigator.platform,
      vendor: navigator.vendor,
      cookieEnabled: navigator.cookieEnabled,
    };
  }

  private getDeviceInfo() {
    if (typeof window === 'undefined') return null;

    return {
      screenWidth: window.screen.width,
      screenHeight: window.screen.height,
      windowWidth: window.innerWidth,
      windowHeight: window.innerHeight,
      devicePixelRatio: window.devicePixelRatio,
    };
  }

  /**
   * Получает текущий user_id из Supabase auth
   */
  private async getUserId(): Promise<string | undefined> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      return user?.id;
    } catch {
      return undefined;
    }
  }

  /**
   * Сохраняет лог в БД
   */
  private async saveToDatabase(entry: ErrorLogEntry) {
    try {
      const { error } = await supabase
        .from('error_logs')
        .insert(entry);

      if (error) {
        console.error('[Logger] Failed to save to database:', error);
      }
    } catch (err) {
      console.error('[Logger] Exception while saving to database:', err);
    }
  }

  /**
   * Базовый метод логирования
   */
  private async log(
    message: string,
    error?: Error,
    options: LogOptions = {}
  ) {
    const {
      level = 'info',
      source = 'frontend',
      componentName,
      additionalData,
      skipDatabase = false,
    } = options;

    // 1. Консольный вывод (всегда в dev, только errors в prod)
    if (this.isDevelopment || level === 'error' || level === 'critical') {
      const consoleMethod = level === 'error' || level === 'critical' ? 'error' :
                           level === 'warning' ? 'warn' : 'log';
      console[consoleMethod](
        `[${level.toUpperCase()}]${componentName ? ` [${componentName}]` : ''} ${message}`,
        error || ''
      );
    }

    // 2. Сохранение в БД (пропускаем для info если skipDatabase = true)
    if (!skipDatabase || level !== 'info') {
      const userId = await this.getUserId();

      const entry: ErrorLogEntry = {
        user_id: userId,
        session_id: this.sessionId,
        error_level: level,
        error_message: message,
        error_stack: error?.stack,
        error_type: error?.name,
        source,
        url: window.location.href,
        component_name: componentName,
        browser_info: this.getBrowserInfo() || undefined,
        device_info: this.getDeviceInfo() || undefined,
        additional_data: additionalData,
      };

      await this.saveToDatabase(entry);
    }

    // 3. Отправка в Sentry/GlitchTip (ОТКЛЮЧЕНО)
    // if (level === 'error' || level === 'critical') {
    //   try {
    //     // @ts-ignore - Sentry может быть не установлен
    //     if (typeof window !== 'undefined' && window.Sentry) {
    //       // @ts-ignore
    //       window.Sentry.captureException(error || new Error(message), {
    //         level: level === 'critical' ? 'fatal' : 'error',
    //         tags: {
    //           component: componentName,
    //           source,
    //         },
    //         extra: additionalData,
    //       });
    //     }
    //   } catch (err) {
    //     // Игнорируем ошибки Sentry
    //   }
    // }
  }

  /**
   * Публичные методы для разных уровней логирования
   */

  info(message: string, options?: Omit<LogOptions, 'level'>) {
    return this.log(message, undefined, { ...options, level: 'info', skipDatabase: true });
  }

  warning(message: string, options?: Omit<LogOptions, 'level'>) {
    return this.log(message, undefined, { ...options, level: 'warning' });
  }

  error(message: string, error?: Error, options?: Omit<LogOptions, 'level'>) {
    return this.log(message, error, { ...options, level: 'error' });
  }

  critical(message: string, error?: Error, options?: Omit<LogOptions, 'level'>) {
    return this.log(message, error, { ...options, level: 'critical' });
  }

  /**
   * Специальный метод для логирования React ошибок из ErrorBoundary
   */
  reactError(error: Error, errorInfo: React.ErrorInfo, componentName?: string) {
    return this.log(
      error.message,
      error,
      {
        level: 'error',
        source: 'frontend',
        componentName: componentName || 'ErrorBoundary',
        additionalData: {
          componentStack: errorInfo.componentStack,
        },
      }
    );
  }
}

// Singleton instance
export const logger = new Logger();

// Экспорт для использования в других местах
export default logger;
