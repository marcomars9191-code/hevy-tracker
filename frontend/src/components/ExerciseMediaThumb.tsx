import React, { useState } from 'react';
import { Dumbbell } from 'lucide-react';

interface ExerciseMediaThumbProps {
  imageUrl?: string;
  gifUrl?: string;
  name: string;
  size?: 'sm' | 'md';
  showGifBadge?: boolean;
}

export const ExerciseMediaThumb: React.FC<ExerciseMediaThumbProps> = ({
  imageUrl,
  gifUrl,
  name,
  size = 'md',
  showGifBadge = false
}) => {
  const [failed, setFailed] = useState(false);
  const src = imageUrl || gifUrl;
  const dim = size === 'sm' ? 'h-10 w-10 rounded-xl' : 'h-12 w-12 rounded-xl';

  if (!src || failed) {
    return (
      <div
        className={`relative flex shrink-0 items-center justify-center ${dim} bg-brand-50 text-brand-600 ring-1 ring-brand-100/80 dark:bg-brand-500/15 dark:text-brand-400 dark:ring-brand-500/20`}
      >
        <Dumbbell className={size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'} />
      </div>
    );
  }

  return (
    <div
      className={`relative shrink-0 overflow-hidden ${dim} bg-white ring-1 ring-slate-200/80 dark:bg-slate-900 dark:ring-slate-700/80`}
    >
      <img
        src={src}
        alt={name}
        loading="lazy"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover"
      />
      {showGifBadge && gifUrl && (
        <span className="absolute bottom-0.5 right-0.5 rounded bg-slate-900/75 px-1 py-[1px] text-[8px] font-bold leading-none text-white backdrop-blur-sm">
          GIF
        </span>
      )}
    </div>
  );
};
