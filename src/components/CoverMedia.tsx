import { useState } from 'react';
import {
  BookOpen,
  FileText,
  Headphones,
  HelpCircle,
  Image as ImageIcon,
  Radio,
  Video,
} from 'lucide-react';
import type { ContentType, CoverKey } from '../types';
import { COVER_ASSETS } from '../utils/contentHelpers';

interface CoverMediaProps {
  coverKey: CoverKey;
  title: string;
  contentType?: ContentType;
  className?: string;
}

const TYPE_ICONS: Record<ContentType, typeof Video> = {
  live: Radio,
  video: Video,
  pdf: FileText,
  audio: Headphones,
  article: BookOpen,
  image: ImageIcon,
  quiz: HelpCircle,
};

export function CoverMedia({
  coverKey,
  title,
  contentType,
  className = 'aspect-[16/10] w-full',
}: CoverMediaProps) {
  const [failed, setFailed] = useState(false);
  const asset = COVER_ASSETS[coverKey] ?? COVER_ASSETS.cobalt;
  const Icon = contentType ? TYPE_ICONS[contentType] : BookOpen;

  if (!asset.src || failed) {
    return (
      <div
        className={`${className} ${asset.bgClass} ${asset.textClass} relative flex flex-col justify-end p-4 overflow-hidden`}
      >
        <Icon className="w-7 h-7 opacity-80 mb-2" aria-hidden="true" />
        <span className="font-display text-sm font-semibold leading-snug line-clamp-2 opacity-95">
          {title}
        </span>
      </div>
    );
  }

  return (
    <div className={`${className} relative bg-[#E2E8F0] overflow-hidden`}>
      <img
        src={asset.src}
        alt={title}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
      />
    </div>
  );
}
