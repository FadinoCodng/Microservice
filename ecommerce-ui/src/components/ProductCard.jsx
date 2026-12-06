// src/components/ProductCard.jsx
// Kartu produk di halaman daftar: gambar, nama, harga, rating, dan stok.

import { Link } from 'react-router-dom'
import { formatRupiah } from '../utils/format'

// Membaca rating dari data produk. Dibuat longgar supaya tetap jalan
// kalau nama field-nya berbeda sedikit.
function readRating(product) {
  const r = product.rating ?? product.review_summary ?? product.summary ?? null
  const average =
    product.average_rating ?? (typeof r === 'number' ? r : (r?.average_rating ?? r?.average ?? null))
  const total = product.total_reviews ?? r?.total_reviews ?? r?.total ?? 0
  return { average: Number(average) || 0, total: Number(total) || 0 }
}

export default function ProductCard({ product }) {
  const { average, total } = readRating(product)
  const hue = (Number(product.id) * 47) % 360
  const stock = product.stock
  const rounded = Math.round(average)

  return (
    <Link to={`/products/${product.id}`} className="pc">
      <div
        className="pc-media"
        style={{
          background: `linear-gradient(135deg, hsl(${hue} 90% 94%), hsl(${hue} 80% 82%))`,
          color: `hsl(${hue} 55% 38%)`,
        }}
      >
        <span>{product.name.charAt(0).toUpperCase()}</span>
        {stock === 0 && <em className="pc-tag pc-tag-out">Habis</em>}
        {stock > 0 && stock <= 5 && <em className="pc-tag">Sisa {stock}</em>}
      </div>

      <div className="pc-body">
        <h3 className="pc-name">{product.name}</h3>
        <p className="pc-price">{formatRupiah(product.price)}</p>

        <div className="pc-meta">
          {total > 0 ? (
            <>
              <span className="stars" aria-label={`Rating ${average.toFixed(1)} dari 5`}>
                {'★'.repeat(rounded)}
                {'☆'.repeat(5 - rounded)}
              </span>
              <span className="muted">
                {average.toFixed(1)} ({total})
              </span>
            </>
          ) : (
            <span className="muted">Belum ada rating</span>
          )}
        </div>

        <span className="pc-cta">Lihat produk</span>
      </div>
    </Link>
  )
}
