/**
 * React ErrorBoundary - ловит все ошибки рендеринга
 * Логирует в БД через logger и показывает fallback UI
 */

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertCircle, Home,RefreshCw } from 'lucide-react';

import { logger } from '@shared/lib/logger';
import { Button } from '@shared/ui/button';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): State {
    // Обновляем state чтобы показать fallback UI
    return {
      hasError: true,
      error,
      errorInfo: null,
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Логируем ошибку
    console.error('ErrorBoundary caught an error:', error, errorInfo);

    // Сохраняем в state для отображения деталей
    this.setState({
      error,
      errorInfo,
    });

    // Отправляем в logger (сохранится в БД + консоль)
    logger.reactError(error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      // Если передан custom fallback - показываем его
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // Иначе показываем дефолтный красивый UI
      return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted p-4">
          <div className="max-w-md w-full bg-card border rounded-lg shadow-lg p-8">
            <div className="flex flex-col items-center text-center space-y-4">
              {/* Иконка */}
              <div className="w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center">
                <AlertCircle className="w-8 h-8 text-destructive" />
              </div>

              {/* Заголовок */}
              <h1 className="text-2xl font-bold text-foreground">
                Что-то пошло не так
              </h1>

              {/* Описание */}
              <p className="text-muted-foreground">
                Произошла непредвиденная ошибка. Мы уже получили уведомление и работаем над исправлением.
              </p>

              {/* Детали ошибки (только в dev режиме) */}
              {import.meta.env.DEV && this.state.error && (
                <details className="w-full mt-4">
                  <summary className="cursor-pointer text-sm text-muted-foreground hover:text-foreground">
                    Технические детали
                  </summary>
                  <div className="mt-2 p-4 bg-muted rounded text-left text-xs font-mono overflow-auto max-h-48">
                    <div className="text-destructive font-bold mb-2">
                      {this.state.error.toString()}
                    </div>
                    <div className="text-muted-foreground whitespace-pre-wrap">
                      {this.state.errorInfo?.componentStack}
                    </div>
                  </div>
                </details>
              )}

              {/* Действия */}
              <div className="flex gap-3 pt-4">
                <Button
                  onClick={this.handleReload}
                  variant="default"
                  className="gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  Перезагрузить
                </Button>
                <Button
                  onClick={this.handleGoHome}
                  variant="outline"
                  className="gap-2"
                >
                  <Home className="w-4 h-4" />
                  На главную
                </Button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
