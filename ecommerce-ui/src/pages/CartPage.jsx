// src/pages/CartPage.jsx
// Halaman keranjang: isi dari cart-service, nama dan harga dari product-service.

import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getCartDetail } from '../api/aggregate'
import { clearCart, removeCartItem, updateCartItem } from '../api/cartApi'
import { useAuth } from '../auth/AuthContext'
import AsyncView from '../components/AsyncView'
import { useAsync } from '../hooks/useAsync'
import { describeError, formatRupiah } from '../utils/format'

export default function CartPage() {
  const { user } = useAuth()
  const userId = user.id // halaman ini hanya bisa dibuka setelah login (lihat RequireAuth)

  const { loading, data, error, reload } = useAsync(() => getCartDetail(userId), [userId])
  const [actionError, setActionError] = useState(null)

  // Menjalankan aksi ke cart-service, lalu memuat ulang keranjang kalau berhasil.
  async function run(action) {
    setActionError(null)
    try {
      await action()
      reload()
    } catch (err) {
      setActionError(err)
    }
  }

  return (
    <section>
      <h1>Keranjang Belanja</h1>
      <p className="muted">Pembeli: {user.name}</p>

      {actionError && <p className="alert alert-error">{describeError(actionError)}</p>}

      <AsyncView loading={loading} error={error} onRetry={reload}>
        {data && data.items.length === 0 && (
          <div className="empty">
            <p>Keranjangmu masih kosong.</p>
            <Link to="/" className="btn-link">
              Mulai belanja
            </Link>
          </div>
        )}

        {data && data.items.length > 0 && (
          <div className="cart-layout">
            <ul className="cart-items">
              {data.items.map((item) => (
                <li key={item.id} className="cart-item">
                  <div className="cart-thumb">
                    {item.product ? item.product.name.charAt(0).toUpperCase() : '?'}
                  </div>

                  <div className="cart-info">
                    <strong>
                      {item.product ? item.product.name : <em>Produk tidak tersedia</em>}
                    </strong>
                    <span className="muted">
                      {item.product ? formatRupiah(item.product.price) : '-'}
                    </span>
                  </div>

                  <div className="cart-qty">
                    <button
                      type="button"
                      className="btn-ghost"
                      aria-label="Kurangi"
                      disabled={item.quantity <= 1}
                      onClick={() => run(() => updateCartItem(item.id, item.quantity - 1))}
                    >
                      -
                    </button>
                    <span className="qty">{item.quantity}</span>
                    <button
                      type="button"
                      className="btn-ghost"
                      aria-label="Tambah"
                      onClick={() => run(() => updateCartItem(item.id, item.quantity + 1))}
                    >
                      +
                    </button>
                  </div>

                  <div className="cart-subtotal">
                    {item.product ? formatRupiah(Number(item.product.price) * item.quantity) : '-'}
                  </div>

                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => run(() => removeCartItem(item.id))}
                  >
                    Hapus
                  </button>
                </li>
              ))}
            </ul>

            <aside className="cart-summary">
              <h3>Ringkasan</h3>
              <p className="total">
                Total <strong>{formatRupiah(data.totalPrice)}</strong>
              </p>
              <button type="button" className="btn-ghost" onClick={() => run(() => clearCart(userId))}>
                Kosongkan keranjang
              </button>
            </aside>
          </div>
        )}
      </AsyncView>
    </section>
  )
}
