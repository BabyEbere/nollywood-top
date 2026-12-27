import { Film } from 'lucide-react';
import { useState } from 'react';

interface CinemaStillProps {
  src?: string;
  alt: string;
  title?: string;
  className?: string;
  aspectClass?: string;
}

export function CinemaStill({
  src,
  alt,
  title,
  className = '',
  aspectClass = 'aspect-video',
}: CinemaStillProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`relative flex ${aspectClass} w-full flex-col items-center justify-center overflow-hidden bg-[#EBE6DF] px-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Film className="mb-2 h-7 w-7 text-[#5C564F]" aria-hidden="true" />
        <span className="font-serif text-base font-medium text-[#181615] line-clamp-2">
          {title || alt}
        </span>
      </div>
    );
  }

  return (
    <div className={`relative ${aspectClass} w-full overflow-hidden bg-[#181615] ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
      />
    </div>
  );
}
