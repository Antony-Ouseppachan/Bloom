interface ProductThumbProps {
  name: string;
  imageUrl?: string;
  size?: 'xs' | 'sm' | 'md';
}

const SIZE_CLASSES: Record<NonNullable<ProductThumbProps['size']>, string> = {
  xs: 'w-7 h-7 rounded-lg',
  sm: 'w-10 h-10 rounded-xl',
  md: 'w-14 h-14 rounded-xl'
};

export function ProductThumb({ name, imageUrl, size = 'md' }: ProductThumbProps) {
  if (!imageUrl) return null;
  return (
    <img
      src={imageUrl}
      alt={name}
      className={`${SIZE_CLASSES[size]} object-cover border border-[var(--border)] bg-white shrink-0`}
    />
  );
}
