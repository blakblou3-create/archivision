import { useState } from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  onAction?: () => void;
  variant?: 'header' | 'drawer';
}

export function PWAInstallButton({
  onAction,
  variant = 'header',
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const buttonClasses =
    variant === 'drawer'
      ? 'inline-flex items-center gap-2 text-sm font-medium text-neutral-900 dark:text-neutral-100 border border-neutral-300 dark:border-neutral-700 rounded-full px-6 py-3 hover:border-neutral-900 dark:hover:border-neutral-300 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:focus-visible:outline-neutral-100'
      : 'inline-flex items-center gap-1.5 text-sm font-medium text-neutral-900 dark:text-neutral-100 border border-neutral-300 dark:border-neutral-700 rounded-full px-4 py-2 hover:border-neutral-900 dark:hover:border-neutral-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:focus-visible:outline-neutral-100';

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => {
          void install();
          onAction?.();
        }}
        className={buttonClasses}
      >
        <Download className="w-4 h-4" aria-hidden="true" />
        <span>Install app</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={buttonClasses}
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>Install app</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 dark:bg-black/75 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
          >
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 p-6 shadow-2xl">
              <h3
                id="ios-install-title"
                className="text-lg font-semibold text-neutral-900 dark:text-neutral-50"
              >
                Install EL AFAK CONSTRUCTION
              </h3>
              <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                1. Tap the{' '}
                <strong className="text-neutral-900 dark:text-neutral-100">
                  Share
                </strong>{' '}
                button in Safari.
                <br />
                2. Scroll down and tap{' '}
                <strong className="text-neutral-900 dark:text-neutral-100">
                  Add to Home Screen
                </strong>
                .
              </p>
              <button
                type="button"
                onClick={() => {
                  setShowIOSGuide(false);
                  onAction?.();
                }}
                className="mt-5 w-full rounded-full bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 py-2.5 text-sm font-medium text-white transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
