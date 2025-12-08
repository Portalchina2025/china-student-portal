import { Copy } from "lucide-react";

import { useToast } from "@shared/hooks/use-toast";
import { Toast, ToastClose, ToastDescription, ToastProvider, ToastTitle, ToastViewport } from "@shared/ui/toast";

export function Toaster() {
  const { toasts } = useToast();

  const handleCopyError = (description: React.ReactNode) => {
    const text = typeof description === 'string' ? description : String(description);
    navigator.clipboard.writeText(text);
  };

  return (
    <ToastProvider>
      {toasts.map(function ({ id, title, description, action, variant, ...props }) {
        const isDestructive = variant === "destructive";
        
        return (
          <Toast key={id} variant={variant} {...props}>
            <div className="grid gap-1 flex-1">
              {title && <ToastTitle>{title}</ToastTitle>}
              {description && <ToastDescription>{description}</ToastDescription>}
            </div>
            {isDestructive && description && (
              <button
                onClick={() => handleCopyError(description)}
                className="shrink-0 p-1.5 rounded hover:bg-red-100 text-red-600 transition-colors"
                title="Скопировать ошибку"
              >
                <Copy className="h-4 w-4" />
              </button>
            )}
            {action}
            <ToastClose />
          </Toast>
        );
      })}
      <ToastViewport />
    </ToastProvider>
  );
}
