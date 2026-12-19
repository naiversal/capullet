import { Link } from 'react-router-dom';
import ProductImage from './ProductImage';
import AddToCart from './AddToCart';
import { formatRupiah } from '../../utils/format';
import { cn, priceText, tag } from '../../utils/ui';
import { productPath } from '../../utils/slug';

/** Kartu produk: foto, label Terlaris/Habis, kategori, nama, harga, tombol +. */
export default function ProductCard({ product, showDescription = false, className = '', priority = false }) {
  const soldOut = product.stock < 1;
  return (
    <Link
      to={productPath(product)}
      className={cn('group flex flex-col overflow-hidden rounded-2xl border border-line bg-white transition hover:border-sky-2 hover:shadow-soft', className)}
    >
      {/* foto 1:1 – sudut atas mengikuti kartu, sudut bawah lurus menempel ke isi kartu */}
      <div className={cn('relative aspect-square overflow-hidden rounded-t-2xl rounded-b-none bg-sky-soft', soldOut && 'opacity-55')}>
        <ProductImage product={product} priority={priority} className="transition duration-300 group-hover:scale-[1.03]" />
        {(soldOut || product.isBestSeller) && <span className={cn(tag, 'absolute top-2.5 left-2.5', soldOut && 'bg-danger')}>{soldOut ? 'Habis' : 'Terlaris'}</span>}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3 lg:p-4">
        <p className="text-xs text-muted">{product.categoryName}</p>
        <h3 className="line-clamp-2 text-[15px] leading-snug font-semibold lg:text-base">{product.name}</h3>
        {showDescription && <p className="line-clamp-2 text-[13px] leading-snug text-muted">{product.description}</p>}
        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <span className={cn(priceText, 'text-base lg:text-lg')}>{formatRupiah(product.price)}</span>
          <AddToCart product={product} />
        </div>
      </div>
    </Link>
  );
}
