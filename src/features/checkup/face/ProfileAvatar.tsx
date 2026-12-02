import { useEffect, useState } from 'react';
import { getFaceAvatar } from '@/lib/storage/photoStore';
import { Avatar3D } from '@/features/beBodywise/Avatar3D';
import { useBeBodywiseStore, type BwGender } from '@/store/useBeBodywiseStore';

interface ProfileAvatarProps {
  hasFaceAvatar: boolean;
  fallbackGender?: BwGender | null;
  size?: number;
  alt?: string;
}

export function ProfileAvatar({
  hasFaceAvatar,
  fallbackGender,
  size = 54,
  alt = 'Your profile picture'
}: ProfileAvatarProps) {
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const avatarUpdatedAt = useBeBodywiseStore((s) => s.avatarUpdatedAt);

  useEffect(() => {
    if (!hasFaceAvatar) {
      setAvatarUrl(null);
      return;
    }
    let active = true;
    let url = '';
    void getFaceAvatar().then((blob) => {
      if (!active || !blob) return;
      url = URL.createObjectURL(blob);
      setAvatarUrl(url);
    });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [hasFaceAvatar, avatarUpdatedAt]);

  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={alt}
        style={{ width: size, height: size }}
        className="rounded-full object-cover border-2 border-[var(--green-btn)] shadow-sm shrink-0"
      />
    );
  }

  if (hasFaceAvatar) {
    return (
      <span
        style={{ width: size, height: size }}
        className="inline-block rounded-full bg-[var(--card-muted)] border-2 border-[var(--green-btn)] shrink-0"
        aria-hidden="true"
      />
    );
  }

  if (fallbackGender) {
    return <Avatar3D variant={fallbackGender} selected size={size} />;
  }

  return null;
}
