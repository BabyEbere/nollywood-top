import { useState } from 'react';

interface CastAvatarProps {
  name: string;
  avatarUrl?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const SIZE_CLASSES: Record<NonNullable<CastAvatarProps['size']>, string> = {
  sm: 'h-9 w-9 text-xs',
  md: 'h-12 w-12 text-sm',
  lg: 'h-16 w-16 text-base',
  xl: 'h-24 w-24 text-2xl',
};

function getInitials(name: string): string {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'NW';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function CastAvatar({ name, avatarUrl, size = 'md' }: CastAvatarProps) {
  const [failed, setFailed] = useState(false);
  const cleanUrl = String(avatarUrl || '').trim();
  const sizeClass = SIZE_CLASSES[size];

  if (cleanUrl && !failed) {
    return (
      <img
        src={cleanUrl}
        alt={`Portrait of ${name}`}
        loading="lazy"
        onError={() => setFailed(true)}
        className={`${sizeClass} shrink-0 rounded-full border border-[#E6E1D8] object-cover object-top bg-[#EAE5DC]`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${sizeClass} inline-flex shrink-0 items-center justify-center rounded-full border border-[#D8D1C4] bg-[#F2EFE9] font-serif font-semibold text-[#14532D]`}
    >
      {getInitials(name)}
    </span>
  );
}
