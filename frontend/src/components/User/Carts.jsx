import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'react-toastify'
import api from '../../api/client'
import { invalidateProductsCache } from '../../api/productCache'
import { useAuth } from '../../context/authContext'

const DOLLAR_TO_INR = 92.65
const formatPrice = (price) => `₹${Math.floor(Number(price || 0) * DOLLAR_TO_INR).toFixed(2)}`

const PAYMENT_OPTIONS = [
  { id: 'Card', label: 'Credit / Debit Card', hint: 'Visa, Mastercard, RuPay' },
  { id: 'UPI', label: 'UPI', hint: 'GPay, PhonePe, Paytm, BHIM' },
  { id: 'Net Banking', label: 'Net Banking', hint: 'All major Indian banks' },
  { id: 'Wallet', label: 'Digital Wallet', hint: 'Cartify Pay, Amazon Pay' },
  { id: 'Cash on Delivery', label: 'Cash on Delivery', hint: 'Pay when delivered' },
]

const Carts = () => {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [cartItems, setCartItems] = useState([])
  const [addresses, setAddresses] = useState([])
  const [coupons, setCoupons] = useState([])
  const [loading, setLoading] = useState(true)
  const [busyItemId, setBusyItemId] = useState(null)
  const [showCheckout, setShowCheckout] = useState(false)
  const [placingOrder, setPlacingOrder] = useState(false)

  const [couponInput, setCouponInput] = useState('')
  const [appliedCouponCode, setAppliedCouponCode] = useState('')
  const [applyingCoupon, setApplyingCoupon] = useState(false)

  const [selectedAddressId, setSelectedAddressId] = useState('custom')
  const [shippingAddress, setShippingAddress] = useState(user?.place || '')
  const [phone, setPhone] = useState(user?.phone || '')

  const [paymentMethod, setPaymentMethod] = useState('Card')
  const [cardDetails, setCardDetails] = useState({
    card_holder: `${user?.firstname || ''} ${user?.surname || ''}`.trim(),
    card_number: '',
    expiry: '',
    cvv: '',
  })
  const [upiDetails, setUpiDetails] = useState({ upi_app: 'Google Pay', upi_id: '' })
  const [netBankingBank, setNetBankingBank] = useState('HDFC Bank')
  const [walletDetails, setWalletDetails] = useState({
    wallet_provider: 'Cartify Pay',
    wallet_phone: user?.phone || '',
  })
  const [deliveryNote, setDeliveryNote] = useState('')

  const formatAddressLine = useCallback(
    (addr) =>
      `${addr.recipient_name}, ${addr.street}, ${addr.city}${addr.state ? `, ${addr.state}` : ''} - ${addr.postal_code}`,
    []
  )

  useEffect(() => {
    let isMounted = true

    const loadCartContext = async () => {
      try {
        const [cartRes, addrRes, couponRes] = await Promise.all([
          api.get('/carts/'),
          api.get('/addresses/').catch(() => ({ data: [] })),
          api.get('/coupons/').catch(() => ({ data: [] })),
        ])
        if (!isMounted) return

        const items = Array.isArray(cartRes.data) ? cartRes.data : []
        const savedAddrs = Array.isArray(addrRes.data) ? addrRes.data : []
        setCartItems(items)
        setAddresses(savedAddrs)
        setCoupons(Array.isArray(couponRes.data) ? couponRes.data : [])

        const defAddr = savedAddrs.find((a) => a.is_default) || savedAddrs[0]
        if (defAddr) {
          setSelectedAddressId(String(defAddr.id))
          setShippingAddress(formatAddressLine(defAddr))
          setPhone(defAddr.phone || user?.phone || '')
        }
      } catch {
        if (isMounted) {
          toast.error('Unable to load your cart')
        }
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    loadCartContext()
    return () => {
      isMounted = false
    }
  }, [formatAddressLine, user?.phone])

  const addressMap = useMemo(
    () => new Map(addresses.map((a) => [String(a.id), a])),
    [addresses]
  )

  const couponMap = useMemo(
    () => new Map(coupons.map((c) => [c.code.toUpperCase(), c])),
    [coupons]
  )

  const subtotal = useMemo(
    () =>
      cartItems.reduce(
        (sum, item) => sum + Number(item.price) * Number(item.quantity || 1),
        0
      ),
    [cartItems]
  )

  const pricing = useMemo(() => {
    const activeRule = appliedCouponCode ? couponMap.get(appliedCouponCode) : null
    let discount = 0
    let activeCode = ''
    if (activeRule && subtotal >= Number(activeRule.min_order_amount || 0)) {
      activeCode = activeRule.code
      discount =
        activeRule.discount_type === 'percent'
          ? Number(((subtotal * Number(activeRule.discount_value)) / 100).toFixed(2))
          : Math.min(subtotal, Number(activeRule.discount_value))
    }
    const taxable = Math.max(0, subtotal - discount)
    const tax = Number((taxable * 0.05).toFixed(2))
    const shipping = subtotal === 0 || subtotal >= 50 ? 0 : 4
    const total = Number((taxable + tax + shipping).toFixed(2))
    return { subtotal, discount, tax, shipping, total, activeCode }
  }, [subtotal, appliedCouponCode, couponMap])

  const updateQuantity = async (item, change) => {
    const quantity = Math.max(1, Number(item.quantity || 1) + change)
    if (quantity === Number(item.quantity || 1)) return

    setBusyItemId(item.id)
    try {
      const response = await api.patch(`/carts/${item.id}/`, { quantity })
      setCartItems((items) =>
        items.map((cartItem) => (cartItem.id === item.id ? response.data : cartItem))
      )
    } catch (error) {
      toast.error(error?.response?.data?.detail || 'Unable to update item quantity')
    } finally {
      setBusyItemId(null)
    }
  }

  const removeItem = async (itemId) => {
    setBusyItemId(itemId)
    try {
      await api.delete(`/carts/${itemId}/`)
      setCartItems((items) => items.filter((item) => item.id !== itemId))
      toast.success('Item removed from cart')
    } catch {
      toast.error('Unable to remove item from cart')
    } finally {
      setBusyItemId(null)
    }
  }

  const handleApplyCoupon = async (codeOverride) => {
    const code = (codeOverride ?? couponInput).trim().toUpperCase()
    if (!code) {
      toast.info('Enter a promo code first')
      return
    }
    setApplyingCoupon(true)
    try {
      const res = await api.post('/coupons/validate/', { coupon_code: code })
      setAppliedCouponCode(res.data.coupon_code || code)
      setCouponInput(code)
      toast.success(`Promo code ${code} applied!`)
    } catch (error) {
      const msg =
        error?.response?.data?.coupon_code ||
        error?.response?.data?.detail ||
        'Invalid promo code'
      toast.error(msg)
      setAppliedCouponCode('')
    } finally {
      setApplyingCoupon(false)
    }
  }

  const handleAddressSelect = (val) => {
    setSelectedAddressId(val)
    if (val === 'custom') return
    const chosen = addressMap.get(val)
    if (chosen) {
      setShippingAddress(formatAddressLine(chosen))
      setPhone(chosen.phone || phone)
    }
  }

  const buildPaymentDetails = () => {
    if (paymentMethod === 'Card') return cardDetails
    if (paymentMethod === 'UPI') return upiDetails
    if (paymentMethod === 'Net Banking') return { bank_name: netBankingBank }
    if (paymentMethod === 'Wallet') return walletDetails
    return { delivery_note: deliveryNote }
  }

  const handlePlaceOrder = async (e) => {
    e.preventDefault()
    setPlacingOrder(true)
    try {
      const res = await api.post('/orders/', {
        shipping_address: shippingAddress.trim(),
        phone: phone.trim(),
        coupon_code: pricing.activeCode || '',
        payment_method: paymentMethod,
        payment_details: buildPaymentDetails(),
      })
      invalidateProductsCache()
      toast.success(
        `Order #${res.data.id} confirmed (${res.data.payment_details?.transaction_ref || 'Success'})`
      )
      setCartItems([])
      setShowCheckout(false)
      navigate('/usersportal/orders')
    } catch (error) {
      const data = error?.response?.data
      toast.error(
        data?.detail ||
          data?.coupon_code ||
          'Unable to place order. Check your payment details.'
      )
    } finally {
      setPlacingOrder(false)
    }
  }

  if (loading) {
    return (
      <main className="cart-page">
        <p className="cart-message">Loading your cart...</p>
      </main>
    )
  }

  return (
    <main className="cart-page w-full">
      <header className="cart-header flex justify-between">
        <div>
          <p className="cart-eyebrow">YOUR CART</p>
          <h1>Shopping cart</h1>
        </div>
        <Link className="cart-continue-link" to="/usersportal/products">
          Continue shopping
        </Link>
      </header>

      {cartItems.length === 0 ? (
        <section className="cart-empty">
          <h2>Your cart is empty</h2>
          <p>Find something you love and it will appear here.</p>
          <Link className="cart-primary-button" to="/usersportal/products">
            Explore products
          </Link>
        </section>
      ) : (
        <div className="cart-layout">
          <section className="cart-items" aria-label="Items in your cart">
            {cartItems.map((item) => (
              <article className="cart-item" key={item.id}>
                <div className="cart-item-image">
                  <img src={item.image} alt={item.title} loading="lazy" decoding="async" />
                </div>
                <div className="cart-item-details">
                  <h2>{item.title}</h2>
                  <p>{formatPrice(item.price)} each</p>
                  {typeof item.stock === 'number' && (
                    <span className="stock-pill">In stock: {item.stock}</span>
                  )}
                </div>
                <div className="cart-quantity" aria-label={`Quantity for ${item.title}`}>
                  <button
                    type="button"
                    aria-label={`Decrease quantity of ${item.title}`}
                    disabled={busyItemId === item.id || Number(item.quantity || 1) <= 1}
                    onClick={() => updateQuantity(item, -1)}
                  >
                    −
                  </button>
                  <span>{item.quantity || 1}</span>
                  <button
                    type="button"
                    aria-label={`Increase quantity of ${item.title}`}
                    disabled={
                      busyItemId === item.id ||
                      (typeof item.stock === 'number' && Number(item.quantity) >= item.stock)
                    }
                    onClick={() => updateQuantity(item, 1)}
                  >
                    +
                  </button>
                </div>
                <strong className="cart-item-total">
                  {formatPrice(Number(item.price) * Number(item.quantity || 1))}
                </strong>
                <button
                  className="cart-remove-button"
                  type="button"
                  disabled={busyItemId === item.id}
                  onClick={() => removeItem(item.id)}
                >
                  Remove
                </button>
              </article>
            ))}
          </section>

          <aside className="cart-summary">
            <h2>Order summary</h2>

            <div className="coupon-box">
              <div className="coupon-input-row">
                <input
                  type="text"
                  placeholder="Promo code (e.g. CARTIFY10)"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                />
                <button
                  type="button"
                  disabled={applyingCoupon}
                  onClick={() => handleApplyCoupon()}
                >
                  {applyingCoupon ? '...' : 'Apply'}
                </button>
              </div>
              {coupons.length > 0 && (
                <div className="coupon-chips">
                  {coupons.map((c) => (
                    <button
                      type="button"
                      key={c.id}
                      className={`coupon-chip ${pricing.activeCode === c.code ? 'active' : ''}`}
                      onClick={() => handleApplyCoupon(c.code)}
                      title={c.description}
                    >
                      {c.code}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="cart-breakdown">
              <div className="cart-summary-row">
                <span>Subtotal</span>
                <strong>{formatPrice(pricing.subtotal)}</strong>
              </div>
              {pricing.discount > 0 && (
                <div className="cart-summary-row cart-summary-discount">
                  <span>Discount ({pricing.activeCode})</span>
                  <strong>−{formatPrice(pricing.discount)}</strong>
                </div>
              )}
              <div className="cart-summary-row">
                <span>GST (5%)</span>
                <span>{formatPrice(pricing.tax)}</span>
              </div>
              <div className="cart-summary-row">
                <span>Shipping</span>
                <span>{pricing.shipping === 0 ? 'FREE' : formatPrice(pricing.shipping)}</span>
              </div>
              <div className="cart-summary-row cart-summary-total">
                <span>Grand Total</span>
                <strong>{formatPrice(pricing.total)}</strong>
              </div>
            </div>

            {!showCheckout ? (
              <button
                className="cart-primary-button"
                type="button"
                onClick={() => setShowCheckout(true)}
              >
                Proceed to checkout
              </button>
            ) : (
              <form className="checkout-form" onSubmit={handlePlaceOrder}>
                {addresses.length > 0 && (
                  <label>
                    Saved Addresses
                    <select
                      value={selectedAddressId}
                      onChange={(e) => handleAddressSelect(e.target.value)}
                    >
                      {addresses.map((addr) => (
                        <option key={addr.id} value={String(addr.id)}>
                          {addr.label} — {addr.street}, {addr.city}
                        </option>
                      ))}
                      <option value="custom">Enter a different address</option>
                    </select>
                  </label>
                )}

                <label>
                  Delivery Address
                  <textarea
                    value={shippingAddress}
                    onChange={(e) => {
                      setSelectedAddressId('custom')
                      setShippingAddress(e.target.value)
                    }}
                    placeholder="House no, street, city, PIN code"
                    rows={2}
                    required
                  />
                </label>

                <label>
                  Contact Phone
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit phone number"
                    required
                  />
                </label>

                <div className="payment-methods-block">
                  <span className="payment-methods-label">Payment Method</span>
                  <div className="payment-method-grid">
                    {PAYMENT_OPTIONS.map((opt) => (
                      <button
                        type="button"
                        key={opt.id}
                        className={`payment-method-pill ${paymentMethod === opt.id ? 'active' : ''}`}
                        onClick={() => setPaymentMethod(opt.id)}
                      >
                        <strong>{opt.label}</strong>
                        <small>{opt.hint}</small>
                      </button>
                    ))}
                  </div>
                </div>

                {paymentMethod === 'Card' && (
                  <div className="payment-subpanel">
                    <label>
                      Cardholder Name
                      <input
                        type="text"
                        placeholder="Name on card"
                        value={cardDetails.card_holder}
                        onChange={(e) =>
                          setCardDetails((p) => ({ ...p, card_holder: e.target.value }))
                        }
                        required
                      />
                    </label>
                    <label>
                      Card Number
                      <input
                        type="text"
                        placeholder="4242 4242 4242 4242"
                        maxLength={19}
                        value={cardDetails.card_number}
                        onChange={(e) =>
                          setCardDetails((p) => ({ ...p, card_number: e.target.value }))
                        }
                        required
                      />
                    </label>
                    <div className="auth-row">
                      <label>
                        Expiry (MM/YY)
                        <input
                          type="text"
                          placeholder="12/28"
                          maxLength={5}
                          value={cardDetails.expiry}
                          onChange={(e) =>
                            setCardDetails((p) => ({ ...p, expiry: e.target.value }))
                          }
                          required
                        />
                      </label>
                      <label>
                        CVV
                        <input
                          type="password"
                          placeholder="123"
                          maxLength={4}
                          value={cardDetails.cvv}
                          onChange={(e) =>
                            setCardDetails((p) => ({ ...p, cvv: e.target.value }))
                          }
                          required
                        />
                      </label>
                    </div>
                  </div>
                )}

                {paymentMethod === 'UPI' && (
                  <div className="payment-subpanel">
                    <label>
                      UPI App
                      <select
                        value={upiDetails.upi_app}
                        onChange={(e) =>
                          setUpiDetails((p) => ({ ...p, upi_app: e.target.value }))
                        }
                      >
                        <option value="Google Pay">Google Pay</option>
                        <option value="PhonePe">PhonePe</option>
                        <option value="Paytm">Paytm</option>
                        <option value="BHIM UPI">BHIM UPI</option>
                      </select>
                    </label>
                    <label>
                      UPI ID
                      <input
                        type="text"
                        placeholder="username@okaxis"
                        value={upiDetails.upi_id}
                        onChange={(e) =>
                          setUpiDetails((p) => ({ ...p, upi_id: e.target.value }))
                        }
                        required
                      />
                    </label>
                  </div>
                )}

                {paymentMethod === 'Net Banking' && (
                  <div className="payment-subpanel">
                    <label>
                      Select Bank
                      <select
                        value={netBankingBank}
                        onChange={(e) => setNetBankingBank(e.target.value)}
                      >
                        <option value="HDFC Bank">HDFC Bank</option>
                        <option value="ICICI Bank">ICICI Bank</option>
                        <option value="State Bank of India">State Bank of India</option>
                        <option value="Axis Bank">Axis Bank</option>
                        <option value="Kotak Mahindra">Kotak Mahindra Bank</option>
                      </select>
                    </label>
                  </div>
                )}

                {paymentMethod === 'Wallet' && (
                  <div className="payment-subpanel">
                    <label>
                      Wallet Provider
                      <select
                        value={walletDetails.wallet_provider}
                        onChange={(e) =>
                          setWalletDetails((p) => ({ ...p, wallet_provider: e.target.value }))
                        }
                      >
                        <option value="Cartify Pay">Cartify Pay</option>
                        <option value="Amazon Pay">Amazon Pay</option>
                        <option value="Paytm Wallet">Paytm Wallet</option>
                      </select>
                    </label>
                    <label>
                      Linked Mobile
                      <input
                        type="tel"
                        placeholder="10-digit mobile number"
                        value={walletDetails.wallet_phone}
                        onChange={(e) =>
                          setWalletDetails((p) => ({ ...p, wallet_phone: e.target.value }))
                        }
                      />
                    </label>
                  </div>
                )}

                {paymentMethod === 'Cash on Delivery' && (
                  <div className="payment-subpanel">
                    <label>
                      Delivery Instructions (Optional)
                      <input
                        type="text"
                        placeholder="e.g. Call on arrival"
                        value={deliveryNote}
                        onChange={(e) => setDeliveryNote(e.target.value)}
                      />
                    </label>
                  </div>
                )}

                <div className="checkout-actions">
                  <button
                    className="cart-primary-button"
                    type="submit"
                    disabled={placingOrder}
                  >
                    {placingOrder
                      ? 'Processing...'
                      : `Pay ${formatPrice(pricing.total)}`}
                  </button>
                  <button
                    type="button"
                    className="cart-remove-button"
                    onClick={() => setShowCheckout(false)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </aside>
        </div>
      )}
    </main>
  )
}

export default Carts
