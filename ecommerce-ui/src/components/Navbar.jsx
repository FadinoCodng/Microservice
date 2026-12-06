// src/components/Navbar.jsx
// Bar promo, menu navigasi, nama user yang sedang login, dan tombol keluar.

import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

export default function Navbar() {
  const { user, logout } = useAuth()

  return (
    <header className="site-header">
      <div className="topbar">Gratis ongkir untuk pembelian pertama &middot; Garansi retur 7 hari</div>

      <div className="navbar">
        <div className="navbar-inner">
          <Link to="/" className="brand">
            <span className="brand-mark">T</span>
            <span className="brand-name">Toko Online</span>
          </Link>

          <nav className="nav-links">
            <NavLink to="/" end>
              Produk
            </NavLink>
            <NavLink to="/cart">Keranjang</NavLink>
          </nav>

          {user ? (
            <div className="user">
              <span className="avatar">{user.name.charAt(0).toUpperCase()}</span>
              <span className="user-name">
                {user.name}
                {user.role === 'admin' && <em className="badge">admin</em>}
              </span>
              <button type="button" className="btn-ghost" onClick={logout}>
                Keluar
              </button>
            </div>
          ) : (
            <NavLink to="/login" className="btn-login">
              Masuk
            </NavLink>
          )}
        </div>
      </div>
    </header>
  )
}
