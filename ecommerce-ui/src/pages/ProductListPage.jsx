// src/pages/ProductListPage.jsx
// Halaman daftar produk: data produk dari product-service, rating dari review-service.

import { useMemo, useState } from 'react'
import { getProductsWithRating } from '../api/aggregate'
import AsyncView from '../components/AsyncView'
import ProductCard from '../components/ProductCard'
import { useAsync } from '../hooks/useAsync'

const FEATURES = [
  { icon: '🚚', title: 'Gratis Ongkir', text: 'Untuk pembelian tertentu' },
  { icon: '🔒', title: 'Pembayaran Aman', text: 'Dilindungi login JWT' },
  { icon: '↩️', title: 'Retur Mudah', text: 'Garansi 7 hari' },
  { icon: '💬', title: 'Review Asli', text: 'Dari pembeli terverifikasi' },
]

export default function ProductListPage() {
  const { loading, data, error, reload } = useAsync(getProductsWithRating)
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('default')

  const products = useMemo(() => {
    if (!data) return []
    const q = query.trim().toLowerCase()
    const filtered = data.products.filter(
      (p) => !q || `${p.name} ${p.description ?? ''}`.toLowerCase().includes(q),
    )
    const sorted = [...filtered]
    if (sort === 'low') sorted.sort((a, b) => Number(a.price) - Number(b.price))
    if (sort === 'high') sorted.sort((a, b) => Number(b.price) - Number(a.price))
    if (sort === 'name') sorted.sort((a, b) => a.name.localeCompare(b.name))
    return sorted
  }, [data, query, sort])

  return (
    <section>
      <div className="hero">
        <div className="hero-text">
          <span className="hero-pill">Promo Akhir Tahun</span>
          <h1>Belanja mudah, aman, dan cepat</h1>
          <p>Temukan produk favoritmu. Masuk dulu untuk mengisi keranjang dan menulis review.</p>

          <div className="search">
            <input
              type="search"
              value={query}
              placeholder="Cari produk..."
              aria-label="Cari produk"
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <span>🛍️</span>
        </div>
      </div>

      <div className="features">
        {FEATURES.map((f) => (
          <div key={f.title} className="feature">
            <span className="feature-icon">{f.icon}</span>
            <div>
              <strong>{f.title}</strong>
              <small>{f.text}</small>
            </div>
          </div>
        ))}
      </div>

      <div className="list-head">
        <h2 className="section-title">Produk Pilihan</h2>
        <label className="sort">
          Urutkan
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="default">Terbaru</option>
            <option value="low">Harga terendah</option>
            <option value="high">Harga tertinggi</option>
            <option value="name">Nama A-Z</option>
          </select>
        </label>
      </div>

      <AsyncView loading={loading} error={error} onRetry={reload}>
        {data?.meta?.stale && (
          <p className="alert alert-info">
            Daftar produk ditampilkan dari data terakhir yang tersimpan. Stok dan harga mungkin belum yang terbaru.
          </p>
        )}
        {data && products.length === 0 && (
          <div className="empty">
            <p>Tidak ada produk yang cocok dengan “{query}”.</p>
          </div>
        )}
        {products.length > 0 && (
          <div className="grid">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </AsyncView>
    </section>
  )
}
