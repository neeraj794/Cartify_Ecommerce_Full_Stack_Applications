import { Link, useLocation } from 'react-router'
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward'
import LocalShippingIcon from '@mui/icons-material/LocalShipping'
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser'
import cartifyLogo from '../assets/images/cartify_logo.png'

const PAYMENT_BADGES = ['Card', 'UPI', 'Net Banking', 'Wallet', 'COD']

const Footer = () => {
  const { pathname } = useLocation()
  const isAdmin = pathname.startsWith('/adminportal')
  const isUser = pathname.startsWith('/usersportal')
  const year = new Date().getFullYear()

  if (!isAdmin && !isUser) {
    return null
  }

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <footer className={`app-footer w-full ${isAdmin ? 'app-footer--admin' : ''}`}>
      <div className="app-footer__inner mx-auto">
        <div className="app-footer__grid grid">
          <div className="app-footer__brand">
            <Link
              to={isAdmin ? '/adminportal/' : '/usersportal/'}
              className="app-footer__logo-pill"
              aria-label="Cartify Home"
            >
              <img src={cartifyLogo} alt="Cartify" />
            </Link>
            <p className="app-footer__tagline">
              {isAdmin
                ? 'Centralized storefront management for catalog inventory, orders, customer accounts, and promotional campaigns.'
                : 'Thoughtfully curated essentials with instant multi-method payments, order tracking, and saved addresses.'}
            </p>
            <div className="app-footer__badges">
              <span className="app-footer__trust">
                <VerifiedUserIcon fontSize="inherit" />
                <span>Secure Checkout</span>
              </span>
              <span className="app-footer__trust">
                <LocalShippingIcon fontSize="inherit" />
                <span>Free Shipping $50+</span>
              </span>
            </div>
          </div>

          {isAdmin ? (
            <>
              <div className="app-footer__col">
                <h3>Workspace</h3>
                <ul>
                  <li><Link to="/adminportal/">Dashboard</Link></li>
                  <li><Link to="/adminportal/products">Product Catalog</Link></li>
                  <li><Link to="/adminportal/addproducts">Add Product</Link></li>
                  <li><Link to="/adminportal/users">Customers</Link></li>
                </ul>
              </div>
              <div className="app-footer__col">
                <h3>Operations</h3>
                <ul>
                  <li><Link to="/adminportal/orders">Customer Orders</Link></li>
                  <li><Link to="/adminportal/coupons">Promo Coupons</Link></li>
                  <li><Link to="/adminportal/addusers">Register User</Link></li>
                </ul>
              </div>
            </>
          ) : (
            <>
              <div className="app-footer__col">
                <h3>Shop</h3>
                <ul>
                  <li><Link to="/usersportal/">Home</Link></li>
                  <li><Link to="/usersportal/products">All Products</Link></li>
                  <li><Link to="/usersportal/wishlist">Saved Wishlist</Link></li>
                  <li><Link to="/usersportal/carts">Shopping Cart</Link></li>
                </ul>
              </div>
              <div className="app-footer__col">
                <h3>Account</h3>
                <ul>
                  <li><Link to="/usersportal/orders">Order History</Link></li>
                  <li><Link to="/usersportal/profile">Profile &amp; Addresses</Link></li>
                  <li><Link to="/usersportal/about">About Cartify</Link></li>
                </ul>
              </div>
            </>
          )}

          <div className="app-footer__col">
            <h3>{isAdmin ? 'Payment Gateways' : 'Accepted Payments'}</h3>
            <div className="app-footer__payments">
              {PAYMENT_BADGES.map((method) => (
                <span key={method} className="app-footer__pay-pill">
                  {method}
                </span>
              ))}
            </div>
            <p className="app-footer__promo-note">
              {isAdmin ? (
                <>Configure discounts in <Link to="/adminportal/coupons">Promo Coupons</Link>.</>
              ) : (
                <>Use code <strong>CARTIFY10</strong> at checkout for 10% off.</>
              )}
            </p>
          </div>
        </div>

        <div className="app-footer__bottom">
          <p className="app-footer__copy">
            © {year} Cartify. All rights reserved.
          </p>
          <button
            type="button"
            className="app-footer__top-btn"
            onClick={scrollToTop}
            aria-label="Back to top"
          >
            <span>Back to top</span>
            <ArrowUpwardIcon fontSize="inherit" />
          </button>
        </div>
      </div>
    </footer>
  )
}

export default Footer
