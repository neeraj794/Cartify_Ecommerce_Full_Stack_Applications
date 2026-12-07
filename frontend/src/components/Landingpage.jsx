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
    <div className="landing-page flex items-center justify-center w-full">
      <ThemeToggle variant="floating" />

      <div className="landing-shell grid overflow-hidden">
        <aside className="landing-brand-panel flex flex-col justify-between">
          <div className="landing-brand-logo inline-flex items-center">
            <img src={cartifyLogo} alt="Cartify" />
          </div>
          <div className="landing-brand-copy">
            <p className="landing-eyebrow uppercase tracking-widest">CURATED EVERYDAY STORE</p>
            <h1>Thoughtful goods, seamless checkout.</h1>
            <p className="landing-lead">
              Sign in to manage your storefront catalog or shop with instant
              Card, UPI, Net Banking, Wallet, and Cash on Delivery checkout.
            </p>
          </div>
          <ul className="landing-highlights flex flex-col">
            <li>Curated catalog with live inventory &amp; verified reviews</li>
            <li>Saved delivery addresses, wishlist &amp; promo codes</li>
            <li>Real-time order tracking &amp; instant payment receipts</li>
          </ul>
        </aside>

        <section className="landing-auth-panel flex flex-col justify-center">
          <div className="role-switcher grid grid-cols-2" role="tablist" aria-label="Portal selection">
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
