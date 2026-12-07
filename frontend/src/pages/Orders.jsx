import { memo, useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'react-toastify'
import api from '../api/client'
import { invalidateProductsCache } from '../api/productCache'

const DOLLAR_TO_INR = 92.65
const formatPrice = (price) => `₹${Math.floor(Number(price || 0) * DOLLAR_TO_INR).toFixed(2)}`

const OrderCard = memo(({ order, isAdmin, busyId, onStatusChange, onCancelOrder }) => {
  const pDetails = order.payment_details
  const canCancel =
    !isAdmin && (order.status === 'pending' || order.status === 'confirmed')

  return (
    <article className="order-card">
      <div className="order-card__head">
        <div>
          <h2>Order #{order.id}</h2>
          <p className="order-meta">
            {isAdmin && <span>Customer: {order.customer_name} • </span>}
            Placed {new Date(order.created_at).toLocaleString()}
          </p>
        </div>
        <div className="order-card__right">
          {isAdmin ? (
            <>
              <select
                value={order.status}
                disabled={busyId === order.id}
                onChange={(e) => onStatusChange(order.id, { status: e.target.value })}
                className="order-status-select"
              >
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="shipped">Shipped</option>
                <option value="delivered">Delivered</option>
                <option value="cancelled">Cancelled</option>
              </select>
              {pDetails && (
                <select
                  value={pDetails.payment_status}
                  disabled={busyId === order.id}
                  onChange={(e) =>
                    onStatusChange(order.id, { payment_status: e.target.value })
                  }
                  className="order-status-select"
                >
                  <option value="paid">Paid</option>
                  <option value="pending_cod">Pending COD</option>
                  <option value="refunded">Refunded</option>
                </select>
              )}
            </>
          ) : (
            <span className={`order-status order-status--${order.status}`}>
              {order.status}
            </span>
          )}
          <strong className="order-total">{formatPrice(order.total_amount)}</strong>
        </div>
      </div>

      <div className="order-payment-strip">
        <div>
          <strong>Payment:</strong> {order.payment_method}{' '}
          {pDetails?.payment_provider ? `(${pDetails.payment_provider})` : ''}
        </div>
        {pDetails && (
          <div className="order-txn-meta">
            <span className="txn-ref">{pDetails.transaction_ref}</span>
            <span className={`payment-badge payment-badge--${pDetails.payment_status}`}>
              {pDetails.payment_status.replace('_', ' ')}
            </span>
          </div>
        )}
      </div>

      <div className="order-address">
        <span>Ship to: {order.shipping_address}</span>
        <span>Phone: {order.phone}</span>
        {order.coupon_code && (
          <span className="coupon-chip active">
            Promo: {order.coupon_code} (−{formatPrice(order.discount_amount)})
          </span>
        )}
      </div>

      <div className="order-totals-strip">
        <span>Subtotal: {formatPrice(order.subtotal_amount)}</span>
        <span>GST: {formatPrice(order.tax_amount)}</span>
        <span>
          Shipping:{' '}
          {Number(order.shipping_fee) === 0 ? 'FREE' : formatPrice(order.shipping_fee)}
        </span>
      </div>

      <div className="order-items">
        {order.items?.map((item) => (
          <div className="order-item-row" key={item.id}>
            <img src={item.product_image} alt={item.product_title} loading="lazy" decoding="async" />
            <div>
              <strong>{item.product_title}</strong>
              <p>
                Qty: {item.quantity} × {formatPrice(item.unit_price)}
              </p>
            </div>
          </div>
        ))}
      </div>

      {canCancel && (
        <div className="order-actions">
          <button
            type="button"
            className="cart-remove-button"
            disabled={busyId === order.id}
            onClick={() => onCancelOrder(order.id)}
          >
            Cancel Order
          </button>
        </div>
      )}
    </article>
  )
})

OrderCard.displayName = 'OrderCard'

const Orders = ({ isAdmin = false }) => {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState(null)

  useEffect(() => {
    let active = true
    api.get('/orders/')
      .then((response) => {
        if (active) {
          setOrders(Array.isArray(response.data) ? response.data : [])
        }
      })
      .catch(() => {
        if (active) {
          toast.error('Unable to load orders')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const handleStatusChange = useCallback(async (orderId, payload) => {
    setBusyId(orderId)
    try {
      const res = await api.patch(`/orders/${orderId}/`, payload)
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.data : o)))
      if (payload.status === 'cancelled') invalidateProductsCache()
      toast.success(`Order #${orderId} updated`)
    } catch {
      toast.error('Unable to update order')
    } finally {
      setBusyId(null)
    }
  }, [])

  const handleCancelOrder = useCallback(async (orderId) => {
    if (!window.confirm(`Cancel Order #${orderId}?`)) return
    setBusyId(orderId)
    try {
      const res = await api.post(`/orders/${orderId}/cancel/`)
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.data : o)))
      invalidateProductsCache()
      toast.info(`Order #${orderId} cancelled and stock restored`)
    } catch (error) {
      toast.error(error?.response?.data?.detail || 'Unable to cancel order')
    } finally {
      setBusyId(null)
    }
  }, [])

  if (loading) {
    return (
      <main className="cart-page">
        <p className="cart-message">Loading orders...</p>
      </main>
    )
  }

  return (
    <main className="cart-page w-full">
      <header className="cart-header flex justify-between">
        <div>
          <p className="cart-eyebrow">{isAdmin ? 'STORE ORDERS' : 'ORDER HISTORY'}</p>
          <h1>{isAdmin ? 'Customer orders & payments' : 'Your orders'}</h1>
        </div>
        <Link
          className="cart-continue-link"
          to={isAdmin ? '/adminportal/products' : '/usersportal/products'}
        >
          Browse products
        </Link>
      </header>

      {orders.length === 0 ? (
        <section className="cart-empty">
          <h2>No orders yet</h2>
          <p>
            {isAdmin
              ? 'Orders placed by customers will appear here.'
              : 'When you complete checkout, your orders will appear here.'}
          </p>
          <Link
            className="cart-primary-button"
            to={isAdmin ? '/adminportal/products' : '/usersportal/products'}
          >
            Explore products
          </Link>
        </section>
      ) : (
        <section className="orders-list">
          {orders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              isAdmin={isAdmin}
              busyId={busyId}
              onStatusChange={handleStatusChange}
              onCancelOrder={handleCancelOrder}
            />
          ))}
        </section>
      )}
    </main>
  )
}

export default Orders
