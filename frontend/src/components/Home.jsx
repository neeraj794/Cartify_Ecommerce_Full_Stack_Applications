import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import api from '../api/client'

const DOLLAR_TO_INR = 92.65
const formatPrice = (price) => `₹${Math.floor(Number(price || 0) * DOLLAR_TO_INR).toFixed(2)}`

const Home = ({ role = 'customer' }) => {
  const isAdmin = role === 'admin'
  const [stats, setStats] = useState(null)

  useEffect(() => {
    if (!isAdmin) return
    let active = true
    api.get('/admin/stats/')
      .then((res) => {
        if (active) setStats(res.data)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [isAdmin])

  if (!isAdmin) {
    return (
      <main className="home-page home-page--customer w-full">
        <section className="home-page__welcome home-page__welcome--customer flex items-center justify-between">
          <div className="home-page__welcome-copy">
            <p className="home-page__eyebrow">WELCOME TO CARTIFY</p>
            <h1>Discover something you will love</h1>
            <p>
              Explore a curated collection of quality products with flexible
              Card, UPI, Net Banking, Wallet, and Cash on Delivery options.
            </p>
            <Link className="home-page__primary-link" to="/usersportal/products">
              Shop now
              <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>
          <div className="home-page__customer-mark" aria-hidden="true">
            <span>C</span>
          </div>
        </section>

        <section className="home-page__section" aria-labelledby="shopping-title">
          <div className="home-page__section-heading">
            <div>
              <p className="home-page__eyebrow">EXPLORE CARTIFY</p>
              <h2 id="shopping-title">Everything you need, made easy</h2>
            </div>
            <p>Simple shopping from discovery to checkout.</p>
          </div>

          <div className="home-page__cards">
            <article className="home-page__card">
              <div className="home-page__card-icon" aria-hidden="true">01</div>
              <h3>Browse products</h3>
              <p>Search, sort, and explore the full Cartify catalog with live stock &amp; reviews.</p>
              <Link to="/usersportal/products">
                View products <span aria-hidden="true">&rarr;</span>
              </Link>
            </article>
            <article className="home-page__card">
              <div className="home-page__card-icon" aria-hidden="true">02</div>
              <h3>Saved wishlist</h3>
              <p>Keep your favorite finds bookmarked and move them to your cart anytime.</p>
              <Link to="/usersportal/wishlist">
                View wishlist <span aria-hidden="true">&rarr;</span>
              </Link>
            </article>
            <article className="home-page__card">
              <div className="home-page__card-icon" aria-hidden="true">03</div>
              <h3>Track orders &amp; profile</h3>
              <p>Manage saved delivery addresses, promo codes, and payment receipts.</p>
              <Link to="/usersportal/orders">
                View orders <span aria-hidden="true">&rarr;</span>
              </Link>
            </article>
          </div>
        </section>
      </main>
    )
  }

  return (
    <main className="home-page w-full">
      <section className="home-page__welcome flex items-center justify-between">
        <div className="home-page__welcome-copy">
          <p className="home-page__eyebrow">ADMIN DASHBOARD</p>
          <h1>Welcome to your store</h1>
          <p>
            Manage products, inventory, customer orders, promo coupons, and payment
            transactions from one place.
          </p>
          <Link className="home-page__primary-link" to="/adminportal/products">
            Browse products
            <span aria-hidden="true">&rarr;</span>
          </Link>
        </div>
        <div className="home-page__welcome-mark" aria-hidden="true">
          <span> C </span>
        </div>
      </section>

      {stats && (
        <section className="home-page__section" aria-labelledby="analytics-title">
          <div className="home-page__section-heading">
            <div>
              <p className="home-page__eyebrow">LIVE MYSQL METRICS</p>
              <h2 id="analytics-title">Store performance</h2>
            </div>
            <p>Real-time figures from cartify_db.</p>
          </div>

          <div className="kpi-grid">
            <article className="kpi-card">
              <span>Total Revenue</span>
              <strong>{formatPrice(stats.total_revenue)}</strong>
            </article>
            <article className="kpi-card">
              <span>Total Orders</span>
              <strong>{stats.total_orders}</strong>
            </article>
            <article className="kpi-card">
              <span>Customers</span>
              <strong>{stats.total_customers}</strong>
            </article>
            <article className="kpi-card">
              <span>Catalog Products</span>
              <strong>{stats.total_products}</strong>
            </article>
            <article className="kpi-card">
              <span>Active Coupons</span>
              <strong>{stats.active_coupons}</strong>
            </article>
          </div>

          {stats.payment_breakdown?.length > 0 && (
            <div className="analytics-subgrid">
              <article className="analytics-panel">
                <h3>Payments by Method</h3>
                <ul className="analytics-list">
                  {stats.payment_breakdown.map((row, idx) => (
                    <li key={`${row.payment_method}-${row.payment_status}-${idx}`}>
                      <span>
                        {row.payment_method} ({row.payment_status.replace('_', ' ')})
                      </span>
                      <strong>
                        {row.count} order(s) • {formatPrice(row.total)}
                      </strong>
                    </li>
                  ))}
                </ul>
              </article>

              <article className="analytics-panel">
                <h3>Low Stock Alerts</h3>
                {stats.low_stock_products?.length > 0 ? (
                  <ul className="analytics-list">
                    {stats.low_stock_products.map((p) => (
                      <li key={p.id}>
                        <Link to={`/adminportal/editproduct/${p.id}`}>{p.title}</Link>
                        <strong className="low-stock-count">{p.stock} left</strong>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="reviews-empty">All products have healthy stock levels.</p>
                )}
              </article>
            </div>
          )}
        </section>
      )}

      <section className="home-page__section" aria-labelledby="overview-title">
        <div className="home-page__section-heading">
          <div>
            <p className="home-page__eyebrow">YOUR WORKSPACE</p>
            <h2 id="overview-title">Store overview</h2>
          </div>
          <p>Choose an area to get started.</p>
        </div>

        <div className="home-page__cards">
          <article className="home-page__card">
            <div className="home-page__card-icon" aria-hidden="true">01</div>
            <h3>Product catalog</h3>
            <p>Add, edit, or remove products and manage live inventory stock.</p>
            <Link to="/adminportal/products">
              View products <span aria-hidden="true">&rarr;</span>
            </Link>
          </article>
          <article className="home-page__card">
            <div className="home-page__card-icon" aria-hidden="true">02</div>
            <h3>Orders &amp; payments</h3>
            <p>Track shipping progress and update payment settlement statuses.</p>
            <Link to="/adminportal/orders">
              Manage orders <span aria-hidden="true">&rarr;</span>
            </Link>
          </article>
          <article className="home-page__card">
            <div className="home-page__card-icon" aria-hidden="true">03</div>
            <h3>Promo coupons</h3>
            <p>Create percentage or flat discount codes for seasonal campaigns.</p>
            <Link to="/adminportal/coupons">
              Manage coupons <span aria-hidden="true">&rarr;</span>
            </Link>
          </article>
        </div>
      </section>
    </main>
  )
}

export default Home
