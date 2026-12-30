import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed top-14 left-1/2 -translate-x-1/2 z-50 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0F172A] text-white text-xs font-medium shadow-md"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#FBBF24]" aria-hidden="true" />
      <span>Offline mode — showing cached app shell</span>
    </div>
  );
}
