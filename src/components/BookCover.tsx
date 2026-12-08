import { useState } from 'react';
import { BookOpen } from 'lucide-react';

interface BookCoverProps {
  title: string;
  author: string;
  category: string;
  coverImage?: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

const CATEGORY_PALETTES: Record<string, { bg: string; accent: string; ink: string }> = {
  Programming: { bg: '#123B65', accent: '#14B8A6', ink: '#F8FAFC' },
  Science: { bg: '#172B4D', accent: '#2563EB', ink: '#F8FAFC' },
  History: { bg: '#1E3A5F', accent: '#38BDF8', ink: '#F8FAFC' },
  Textbooks: { bg: '#0F2942', accent: '#14B8A6', ink: '#F8FAFC' },
  'Reference Books': { bg: '#1E293B', accent: '#60A5FA', ink: '#F8FAFC' },
  Stories: { bg: '#1B365D', accent: '#2DD4BF', ink: '#F8FAFC' },
  'Self Help': { bg: '#163A5F', accent: '#3B82F6', ink: '#F8FAFC' },
  'Other Categories': { bg: '#172B4D', accent: '#14B8A6', ink: '#F8FAFC' },
};

export function BookCover({ title, author, category, coverImage, className = '', size = 'md' }: BookCoverProps) {
  const [imgError, setImgError] = useState(false);
  const palette = CATEGORY_PALETTES[category] || CATEGORY_PALETTES['Other Categories'];

  if (coverImage && !imgError) {
    return (
      <div className={`relative aspect-[3/4] overflow-hidden rounded-lg bg-slate-100 border border-slate-200 ${className}`}>
        <img
          src={coverImage}
          alt={`Cover of ${title} by ${author}`}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
        />
      </div>
    );
  }

  const titleClasses =
    size === 'sm'
      ? 'text-xs leading-snug line-clamp-3'
      : size === 'lg'
      ? 'text-xl leading-tight line-clamp-4'
      : 'text-sm leading-snug line-clamp-3';

  return (
    <div
      style={{ backgroundColor: palette.bg, color: palette.ink }}
      className={`relative aspect-[3/4] overflow-hidden rounded-lg border border-slate-200 flex flex-col justify-between p-4 select-none ${className}`}
    >
      {/* Subtle architectural line art motif */}
      <svg
        aria-hidden="true"
        viewBox="0 0 180 240"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
        fill="none"
      >
        <rect x="14" y="14" width="152" height="212" stroke={palette.accent} strokeWidth="1" />
        <circle cx="140" cy="60" r="42" stroke={palette.accent} strokeWidth="1" />
        <line x1="14" y1="184" x2="166" y2="184" stroke={palette.accent} strokeWidth="1" />
      </svg>

      {/* Spine crease highlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-2.5 bg-gradient-to-r from-black/30 to-transparent"
      />

      <div className="relative z-10 pl-1">
        <div className="flex items-center justify-between gap-2 text-[10px] font-medium tracking-wider uppercase opacity-80">
          <span className="truncate">{category}</span>
          <BookOpen className="h-3.5 w-3.5 shrink-0" style={{ color: palette.accent }} />
        </div>
        <h4 className={`mt-3 font-editorial font-semibold ${titleClasses}`}>{title}</h4>
      </div>

      <div className="relative z-10 pl-1 pt-2 border-t border-white/15">
        <p className="text-[11px] font-medium text-white/80 truncate">{author}</p>
      </div>
    </div>
  );
}
