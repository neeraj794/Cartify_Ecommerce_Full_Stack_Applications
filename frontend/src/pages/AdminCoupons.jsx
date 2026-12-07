import { useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import api from '../api/client'

const AdminCoupons = () => {
  const [coupons, setCoupons] = useState([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({
    code: '',
    description: '',
    discount_type: 'percent',
    discount_value: 10,
    min_order_amount: 0,
    is_active: true,
  })
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    let active = true
    api.get('/coupons/')
      .then((res) => {
        if (active) setCoupons(Array.isArray(res.data) ? res.data : [])
      })
      .catch(() => {
        if (active) toast.error('Unable to load promo coupons')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const handleCreate = async (e) => {
    e.preventDefault()
    setCreating(true)
    try {
      const res = await api.post('/coupons/', {
        ...form,
        code: form.code.trim().toUpperCase(),
        discount_value: Number(form.discount_value),
        min_order_amount: Number(form.min_order_amount),
      })
      setCoupons((prev) => [res.data, ...prev])
      setForm({
        code: '',
        description: '',
        discount_type: 'percent',
        discount_value: 10,
        min_order_amount: 0,
        is_active: true,
      })
      toast.success('Promo coupon created')
    } catch (error) {
      toast.error(error?.response?.data?.code?.[0] || 'Unable to create coupon')
    } finally {
      setCreating(false)
    }
  }

  const handleToggleActive = async (coupon) => {
    try {
      const res = await api.patch(`/coupons/${coupon.id}/`, {
        is_active: !coupon.is_active,
      })
      setCoupons((prev) => prev.map((c) => (c.id === coupon.id ? res.data : c)))
      toast.info(`Coupon ${coupon.code} ${res.data.is_active ? 'activated' : 'paused'}`)
    } catch {
      toast.error('Unable to update coupon')
    }
  }

  const handleDelete = async (id, code) => {
    if (!window.confirm(`Delete coupon ${code}?`)) return
    try {
      await api.delete(`/coupons/${id}/`)
      setCoupons((prev) => prev.filter((c) => c.id !== id))
      toast.success(`Coupon ${code} deleted`)
    } catch {
      toast.error('Unable to delete coupon')
    }
  }

  return (
    <main className="cart-page w-full">
      <header className="cart-header flex justify-between">
        <div>
          <p className="cart-eyebrow">PROMOTIONS</p>
          <h1>Promo Codes &amp; Coupons</h1>
        </div>
      </header>

      <div className="profile-grid">
        <section className="profile-card">
          <h2>Create New Coupon</h2>
          <form className="checkout-form" onSubmit={handleCreate}>
            <label>
              Coupon Code
              <input
                type="text"
                placeholder="e.g. SAVE20"
                value={form.code}
                onChange={(e) => setForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))}
                required
              />
            </label>
            <label>
              Description
              <input
                type="text"
                placeholder="20% off weekend sale"
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              />
            </label>
            <div className="auth-row">
              <label>
                Discount Type
                <select
                  value={form.discount_type}
                  onChange={(e) => setForm((p) => ({ ...p, discount_type: e.target.value }))}
                >
                  <option value="percent">Percentage (%)</option>
                  <option value="fixed">Fixed ($ USD base)</option>
                </select>
              </label>
              <label>
                Discount Value
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  value={form.discount_value}
                  onChange={(e) => setForm((p) => ({ ...p, discount_value: e.target.value }))}
                  required
                />
              </label>
            </div>
            <label>
              Minimum Order Amount ($ USD base)
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.min_order_amount}
                onChange={(e) => setForm((p) => ({ ...p, min_order_amount: e.target.value }))}
              />
            </label>
            <button type="submit" className="cart-primary-button" disabled={creating}>
              {creating ? 'Creating...' : 'Create Coupon'}
            </button>
          </form>
        </section>

        <section className="profile-card">
          <h2>Existing Coupons</h2>
          {loading ? (
            <p>Loading coupons...</p>
          ) : coupons.length === 0 ? (
            <p>No coupons found.</p>
          ) : (
            <div className="saved-address-list">
              {coupons.map((c) => (
                <article className="saved-address-item" key={c.id}>
                  <div>
                    <div className="saved-address-top">
                      <strong>{c.code}</strong>
                      <span className={`coupon-chip ${c.is_active ? 'active' : ''}`}>
                        {c.is_active ? 'Active' : 'Paused'}
                      </span>
                    </div>
                    <p>{c.description || 'Store promotion'}</p>
                    <p>
                      {c.discount_type === 'percent'
                        ? `${c.discount_value}% off`
                        : `$${c.discount_value} off`}{' '}
                      • Min order ${c.min_order_amount}
                    </p>
                  </div>
                  <div className="saved-address-actions">
                    <button
                      type="button"
                      className="coupon-chip"
                      onClick={() => handleToggleActive(c)}
                    >
                      {c.is_active ? 'Pause' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      className="cart-remove-button"
                      onClick={() => handleDelete(c.id, c.code)}
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  )
}

export default AdminCoupons
