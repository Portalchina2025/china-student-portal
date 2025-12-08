import * as React from "react";

/**
 * Safari-compatible Portal wrapper
 * Automatically detects Safari and renders without Portal to avoid rendering issues
 * Use this instead of Radix UI Portal components directly
 */

const isSafari = () => {
  if (typeof navigator === 'undefined') return false;
  return /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
};

interface SafariPortalProps {
  children: React.ReactNode;
  container?: HTMLElement | null;
  [key: string]: any;
}

export function createSafariPortal(PortalComponent: React.ComponentType<any>) {
  return ({ children, ...props }: SafariPortalProps) => {
    if (isSafari()) {
      return <>{children}</>;
    }
    return <PortalComponent {...props}>{children}</PortalComponent>;
  };
}

export function useSafariPortal() {
  return isSafari();
}
