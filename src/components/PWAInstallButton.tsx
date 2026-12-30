import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'primary' | 'subtle' | 'full';
  label?: string;
}

export function PWAInstallButton({
  variant = 'subtle',
  label = 'Install App',
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  const buttonClass =
    variant === 'primary'
      ? 'inline-flex items-center justify-center gap-2 h-11 px-4 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0 cursor-pointer'
      : variant === 'full'
        ? 'w-full inline-flex items-center justify-center gap-2 h-12 px-5 rounded-xl bg-[#0F172A] text-white text-sm font-semibold hover:bg-[#1E293B] transition-colors whitespace-nowrap cursor-pointer'
        : 'inline-flex items-center justify-center gap-2 h-10 px-3.5 rounded-xl border border-[#CBD5E1] bg-white text-[#0F172A] text-sm font-medium hover:bg-[#F1F5F9] transition-colors whitespace-nowrap shrink-0 cursor-pointer';

  return (
    <>
      <button type="button" onClick={() => void handleClick()} className={buttonClass}>
        <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </button>

      {showGuide &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0F172A]/50 backdrop-blur-sm p-0 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="install-guide-title"
          >
            <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl p-6 border border-[#E5E7EB]">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center shrink-0">
                    <Smartphone className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 id="install-guide-title" className="font-display text-lg font-bold text-[#0F172A]">
                      Install KARTIK SIR on Phone
                    </h2>
                    <p className="text-xs text-[#64748B]">Launches fullscreen like a native app</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="Close install guide"
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-[#64748B] hover:bg-[#F1F5F9] cursor-pointer"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              {isIOS ? (
                <ol className="mt-5 space-y-3 text-sm text-[#334155]">
                  <li className="flex gap-3">
                    <span className="font-mono font-semibold text-[#1D4ED8]">1.</span>
                    <span>Tap the <strong>Share</strong> icon in the Safari toolbar.</span>
                  </li>
                  <li className="flex gap-3">
                    <span className="font-mono font-semibold text-[#1D4ED8]">2.</span>
                    <span>Scroll down and select <strong>Add to Home Screen</strong>.</span>
                  </li>
                  <li className="flex gap-3">
                    <span className="font-mono font-semibold text-[#1D4ED8]">3.</span>
                    <span>Tap <strong>Add</strong> to place KARTIK SIR right on your home screen.</span>
                  </li>
                </ol>
              ) : (
                <ol className="mt-5 space-y-3 text-sm text-[#334155]">
                  <li className="flex gap-3">
                    <span className="font-mono font-semibold text-[#1D4ED8]">1.</span>
                    <span>Open this app link in <strong>Google Chrome</strong> on your Android phone.</span>
                  </li>
                  <li className="flex gap-3">
                    <span className="font-mono font-semibold text-[#1D4ED8]">2.</span>
                    <span>Tap the <strong>three-dot menu</strong> in the top-right corner.</span>
                  </li>
                  <li className="flex gap-3">
                    <span className="font-mono font-semibold text-[#1D4ED8]">3.</span>
                    <span>Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</span>
                  </li>
                </ol>
              )}

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="mt-6 w-full h-11 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] transition-colors cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
