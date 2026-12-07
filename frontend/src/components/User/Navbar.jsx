import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import cartifyLogo from '../../assets/images/cartify_logo.png'
import AdminNavbar from '../Admin/AdminNavbar'
import UserNavbar from '../User/UserNavbar'
import ThemeToggle from '../ThemeToggle'

const Navbar = () => {
  const location = useLocation()
  const isAdmin = location.pathname.startsWith('/adminportal')
  const [menuOpen, setMenuOpen] = useState(false)

  const closeMenu = () => setMenuOpen(false)

  return (
    <header className={`navbar ${menuOpen ? 'navbar--open' : ''}`}>
      <Link
        className="logo"
        to={isAdmin ? '/adminportal/' : '/usersportal/'}
        onClick={closeMenu}
        aria-label="Cartify Home"
      >
        <img src={cartifyLogo} alt="Cartify" />
      </Link>

      {isAdmin ? (
        <AdminNavbar onNavigate={closeMenu} />
      ) : (
        <UserNavbar onNavigate={closeMenu} />
      )}

      <div className="navbar-controls flex items-center">
        <ThemeToggle variant="navbar" />
        <button
          type="button"
          className="navbar-toggle"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          <span className="hamburger-box" aria-hidden="true">
            <span className="hamburger-line hamburger-line--top" />
            <span className="hamburger-line hamburger-line--mid" />
            <span className="hamburger-line hamburger-line--bot" />
          </span>
        </button>
      </div>
    </header>
  )
}

export default Navbar
