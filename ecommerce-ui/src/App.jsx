// src/App.jsx
// Kerangka aplikasi: navigasi dan peta halaman (routes).

import { Link, Route, Routes } from 'react-router-dom'
import AuthProvider from './auth/AuthProvider'
import Navbar from './components/Navbar'
import RequireAuth from './components/RequireAuth'
import CartPage from './pages/CartPage'
import LoginPage from './pages/LoginPage'
import ProductDetailPage from './pages/ProductDetailPage'
import ProductListPage from './pages/ProductListPage'

export default function App() {
  return (
    <AuthProvider>
      <Navbar />
      <main className="container">
        <Routes>
          <Route path="/" element={<ProductListPage />} />
          <Route path="/products/:id" element={<ProductDetailPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/cart"
            element={
              <RequireAuth>
                <CartPage />
              </RequireAuth>
            }
          />
          <Route path="*" element={<p>Halaman tidak ditemukan.</p>} />
        </Routes>
      </main>

      <footer className="footer">
        <div className="footer-inner">
          <div>
            <strong className="footer-brand">Toko Online</strong>
            <p>Belanja produk pilihan dengan akun yang aman.</p>
          </div>
          <div>
            <h4>Belanja</h4>
            <Link to="/">Semua produk</Link>
            <Link to="/cart">Keranjang</Link>
          </div>
          <div>
            <h4>Bantuan</h4>
            <span>Pembayaran aman</span>
            <span>Retur 7 hari</span>
          </div>
          <div>
            <h4>Teknologi</h4>
            <span>Microservices &amp; API Gateway</span>
            <span>Autentikasi JWT</span>
          </div>
        </div>
        <p className="footer-copy">Proyek Microservices &middot; Politeknik Negeri Padang</p>
      </footer>
    </AuthProvider>
  )
}
