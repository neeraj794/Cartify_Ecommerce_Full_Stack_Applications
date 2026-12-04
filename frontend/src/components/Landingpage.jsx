import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import LockResetIcon from '@mui/icons-material/LockReset'
import Adminlogin from './Admin/Adminlogin'
import Userlogin from './User/Userlogin'
import ThemeToggle from './ThemeToggle'
import cartifyLogo from '../assets/images/cartify_logo.png'
import { useAuth } from '../context/authContext'

const Landingpage = () => {
  const [isAdminTab, setIsAdminTab] = useState(true)
  const { isAuthenticated, isAdmin } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (isAuthenticated) {
      navigate(isAdmin ? '/adminportal/' : '/usersportal/', { replace: true })
    }
  }, [isAuthenticated, isAdmin, navigate])

  return (
    <div className="landing-page">
      <ThemeToggle variant="floating" />

      <div className="landing-shell">
        <aside className="landing-brand-panel">
          <div className="landing-brand-logo">
            <img src={cartifyLogo} alt="Cartify" />
          </div>
          <div className="landing-brand-copy">
            <p className="landing-eyebrow">CURATED EVERYDAY STORE</p>
            <h1>Thoughtful goods, seamless checkout.</h1>
            <p className="landing-lead">
              Sign in to manage your storefront catalog or shop with instant
              Card, UPI, Net Banking, Wallet, and Cash on Delivery checkout.
            </p>
          </div>
          <ul className="landing-highlights">
            <li>Curated catalog with live inventory &amp; verified reviews</li>
            <li>Saved delivery addresses, wishlist &amp; promo codes</li>
            <li>Real-time order tracking &amp; instant payment receipts</li>
          </ul>
        </aside>

        <section className="landing-auth-panel">
          <div className="role-switcher" role="tablist" aria-label="Portal selection">
            <div
              className={`role-switcher__indicator ${isAdminTab ? 'is-left' : 'is-right'}`}
              aria-hidden="true"
            />
            <button
              type="button"
              role="tab"
              aria-selected={isAdminTab}
              className={isAdminTab ? 'active' : ''}
              onClick={() => setIsAdminTab(true)}
            >
              Admin
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={!isAdminTab}
              className={!isAdminTab ? 'active' : ''}
              onClick={() => setIsAdminTab(false)}
            >
              User
            </button>
          </div>

          <div className="form-box">
            {isAdminTab ? <Adminlogin /> : <Userlogin />}
          </div>

          <div className="forgot-password">
            <Link to="/forget" className="forgot-password-link">
              <LockResetIcon fontSize="small" />
              <span>Forgot Password?</span>
            </Link>
          </div>
        </section>
      </div>
    </div>
  )
}

export default Landingpage
