import { useState } from 'react';
import { cn } from '../../utils/ui';
import { assetUrl, imageSrcSet } from '../../utils/config';

/**
 * Gambar produk, dengan placeholder berwarna bila produk belum punya foto.
 * `priority`: foto yang langsung terlihat saat halaman dibuka (foto utama detail, kartu teratas)
 * dimuat lebih dulu, bukan ditunda (lazy) – mempercepat tampilnya konten utama (LCP).
 * `sizes`: lebar tampil foto (atribut sizes) agar browser memilih versi kecil yang pas dari srcset.
 */
const PALETTE = ['bg-sky-soft', 'bg-success-soft', 'bg-warning-soft', 'bg-purple-soft', 'bg-danger-soft', 'bg-sky-2'];

export default function ProductImage({ product, className = '', priority = false, sizes = '(min-width: 1024px) 280px, 44vw' }) {
  const [broken, setBroken] = useState(false);
  if (product?.image && !broken) {
    const srcSet = imageSrcSet(product.image);
    return (
      <img
        className={cn('size-full object-cover', className)}
        src={assetUrl(product.image)}
        srcSet={srcSet}
        sizes={srcSet ? sizes : undefined}
        alt={product.name}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
        onError={() => setBroken(true)}
      />
    );
  }
  const name = product?.name || '?';
  const initials = name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
  return (
    <div
      className={cn('grid size-full place-items-center text-[22px] font-extrabold text-navy/70', PALETTE[(product?.productId ?? product?.id ?? 0) % PALETTE.length], className)}
      role="img"
      aria-label={name}
    >
      <span>{initials}</span>
    </div>
  );
}
