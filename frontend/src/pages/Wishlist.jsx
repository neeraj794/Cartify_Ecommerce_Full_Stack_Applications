import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'react-toastify'
import api from '../api/client'

const DOLLAR_TO_INR = 92.65
const formatPrice = (price) => `₹${Math.floor(Number(price || 0) * DOLLAR_TO_INR).toFixed(2)}`

const Wishlist = () => {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    let active = true
    api.get('/wishlist/')
      .then((res) => {
        if (active) setItems(Array.isArray(res.data) ? res.data : [])
      })
      .catch(() => {
        if (active) toast.error('Unable to load wishlist')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const handleMoveToCart = async (itemId) => {
    setBusyId(itemId)
    try {
      await api.post(`/wishlist/${itemId}/move-to-cart/`)
      setItems((prev) => prev.filter((item) => item.id !== itemId))
      toast.success('Moved to your cart')
      navigate('/usersportal/carts')
    } catch (error) {
      toast.error(error?.response?.data?.detail || 'Unable to move item to cart')
    } finally {
      setBusyId(null)
    }
  }

  const handleRemove = async (itemId) => {
    setBusyId(itemId)
    try {
      await api.delete(`/wishlist/${itemId}/`)
      setItems((prev) => prev.filter((item) => item.id !== itemId))
      toast.info('Removed from wishlist')
    } catch {
      toast.error('Unable to remove item')
    } finally {
      setBusyId(null)
    }
  }

  if (loading) {
    return (
      <main className="cart-page">
        <p className="cart-message">Loading your wishlist...</p>
      </main>
    )
  }

  return (
    <main className="cart-page w-full">
      <header className="cart-header flex justify-between">
        <div>
          <p className="cart-eyebrow">SAVED ITEMS</p>
          <h1>Your wishlist</h1>
        </div>
        <Link className="cart-continue-link" to="/usersportal/products">
          Continue shopping
        </Link>
      </header>

      {items.length === 0 ? (
        <section className="cart-empty">
          <h2>Your wishlist is empty</h2>
          <p>Tap the heart icon on any product to save it for later.</p>
          <Link className="cart-primary-button" to="/usersportal/products">
            Explore products
          </Link>
        </section>
      ) : (
        <div className="orders-list">
          {items.map((item) => {
            const p = item.product
            return (
              <article className="cart-item" key={item.id}>
                <div className="cart-item-image">
                  <img src={p.image} alt={p.title} />
                </div>
                <div className="cart-item-details">
                  <h2>{p.title}</h2>
                  <p>{formatPrice(p.price)} • {p.category}</p>
                  <span className={`stock-pill ${p.stock === 0 ? 'out' : ''}`}>
                    {p.stock === 0 ? 'Out of stock' : `In stock (${p.stock})`}
                  </span>
                </div>
                <button
                  type="button"
                  className="cart-primary-button"
                  disabled={busyId === item.id || p.stock < 1}
                  onClick={() => handleMoveToCart(item.id)}
                >
                  Move to Cart
                </button>
                <button
                  type="button"
                  className="cart-remove-button"
                  disabled={busyId === item.id}
                  onClick={() => handleRemove(item.id)}
                >
                  Remove
                </button>
              </article>
            )
          })}
        </div>
      )}
    </main>
  )
}

export default Wishlist
