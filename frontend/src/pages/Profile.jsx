import { useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import api from '../api/client'
import { useAuth } from '../context/authContext'

const Profile = () => {
  const { user, updateProfile } = useAuth()
  const [profile, setProfile] = useState({
    firstname: user?.firstname || '',
    surname: user?.surname || '',
    phone: user?.phone || '',
    place: user?.place || '',
    dob: user?.dob || '',
  })
  const [savingProfile, setSavingProfile] = useState(false)

  const [addresses, setAddresses] = useState([])
  const [newAddress, setNewAddress] = useState({
    label: 'Home',
    recipient_name: `${user?.firstname || ''} ${user?.surname || ''}`.trim(),
    phone: user?.phone || '',
    street: '',
    city: user?.place || '',
    state: '',
    postal_code: '',
    is_default: true,
  })
  const [savingAddress, setSavingAddress] = useState(false)

  useEffect(() => {
    let active = true
    api.get('/addresses/')
      .then((res) => {
        if (active) setAddresses(Array.isArray(res.data) ? res.data : [])
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    setSavingProfile(true)
    try {
      await updateProfile({
        ...profile,
        dob: profile.dob || null,
      })
      toast.success('Profile updated')
    } catch {
      toast.error('Unable to update profile')
    } finally {
      setSavingProfile(false)
    }
  }

  const handleAddAddress = async (e) => {
    e.preventDefault()
    setSavingAddress(true)
    try {
      const res = await api.post('/addresses/', newAddress)
      setAddresses((prev) => {
        const mapped = res.data.is_default
          ? prev.map((a) => ({ ...a, is_default: false }))
          : prev
        return [res.data, ...mapped]
      })
      setNewAddress((prev) => ({ ...prev, street: '', state: '', postal_code: '' }))
      toast.success('Address saved')
    } catch {
      toast.error('Unable to save address')
    } finally {
      setSavingAddress(false)
    }
  }

  const handleSetDefault = async (addrId) => {
    try {
      await api.patch(`/addresses/${addrId}/`, { is_default: true })
      setAddresses((prev) => prev.map((a) => ({ ...a, is_default: a.id === addrId })))
      toast.success('Default address updated')
    } catch {
      toast.error('Unable to update default address')
    }
  }

  const handleDeleteAddress = async (addrId) => {
    try {
      await api.delete(`/addresses/${addrId}/`)
      setAddresses((prev) => prev.filter((a) => a.id !== addrId))
      toast.info('Address deleted')
    } catch {
      toast.error('Unable to delete address')
    }
  }

  return (
    <main className="cart-page w-full">
      <header className="cart-header flex justify-between">
        <div>
          <p className="cart-eyebrow">ACCOUNT SETTINGS</p>
          <h1>Profile &amp; Saved Addresses</h1>
        </div>
      </header>

      <div className="profile-grid">
        <section className="profile-card">
          <h2>Personal Details</h2>
          <p className="profile-email">Signed in as <strong>{user?.email}</strong></p>
          <form className="checkout-form" onSubmit={handleSaveProfile}>
            <div className="auth-row">
              <label>
                First Name
                <input
                  type="text"
                  value={profile.firstname}
                  onChange={(e) => setProfile((p) => ({ ...p, firstname: e.target.value }))}
                  required
                />
              </label>
              <label>
                Last Name
                <input
                  type="text"
                  value={profile.surname}
                  onChange={(e) => setProfile((p) => ({ ...p, surname: e.target.value }))}
                  required
                />
              </label>
            </div>
            <div className="auth-row">
              <label>
                Phone
                <input
                  type="tel"
                  value={profile.phone}
                  onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
                />
              </label>
              <label>
                City / Place
                <input
                  type="text"
                  value={profile.place}
                  onChange={(e) => setProfile((p) => ({ ...p, place: e.target.value }))}
                />
              </label>
            </div>
            <label>
              Date of Birth
              <input
                type="date"
                value={profile.dob || ''}
                onChange={(e) => setProfile((p) => ({ ...p, dob: e.target.value }))}
              />
            </label>
            <button type="submit" className="cart-primary-button" disabled={savingProfile}>
              {savingProfile ? 'Saving...' : 'Save Profile'}
            </button>
          </form>
        </section>

        <section className="profile-card">
          <h2>Saved Delivery Addresses</h2>

          {addresses.length > 0 && (
            <div className="saved-address-list">
              {addresses.map((addr) => (
                <article className="saved-address-item" key={addr.id}>
                  <div>
                    <div className="saved-address-top">
                      <strong>{addr.label}</strong>
                      {addr.is_default && <span className="coupon-chip active">Default</span>}
                    </div>
                    <p>
                      {addr.recipient_name} • {addr.phone}
                    </p>
                    <p>
                      {addr.street}, {addr.city}
                      {addr.state ? `, ${addr.state}` : ''} - {addr.postal_code}
                    </p>
                  </div>
                  <div className="saved-address-actions">
                    {!addr.is_default && (
                      <button
                        type="button"
                        className="coupon-chip"
                        onClick={() => handleSetDefault(addr.id)}
                      >
                        Set Default
                      </button>
                    )}
                    <button
                      type="button"
                      className="cart-remove-button"
                      onClick={() => handleDeleteAddress(addr.id)}
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}

          <form className="checkout-form" onSubmit={handleAddAddress}>
            <h3>Add New Address</h3>
            <div className="auth-row">
              <label>
                Label
                <select
                  value={newAddress.label}
                  onChange={(e) => setNewAddress((p) => ({ ...p, label: e.target.value }))}
                >
                  <option value="Home">Home</option>
                  <option value="Work">Work</option>
                  <option value="Other">Other</option>
                </select>
              </label>
              <label>
                Recipient Name
                <input
                  type="text"
                  value={newAddress.recipient_name}
                  onChange={(e) =>
                    setNewAddress((p) => ({ ...p, recipient_name: e.target.value }))
                  }
                  required
                />
              </label>
            </div>
            <label>
              Street Address
              <input
                type="text"
                placeholder="Flat / House No, Street, Landmark"
                value={newAddress.street}
                onChange={(e) => setNewAddress((p) => ({ ...p, street: e.target.value }))}
                required
              />
            </label>
            <div className="auth-row">
              <label>
                City
                <input
                  type="text"
                  value={newAddress.city}
                  onChange={(e) => setNewAddress((p) => ({ ...p, city: e.target.value }))}
                  required
                />
              </label>
              <label>
                State
                <input
                  type="text"
                  value={newAddress.state}
                  onChange={(e) => setNewAddress((p) => ({ ...p, state: e.target.value }))}
                />
              </label>
            </div>
            <div className="auth-row">
              <label>
                Postal Code
                <input
                  type="text"
                  value={newAddress.postal_code}
                  onChange={(e) => setNewAddress((p) => ({ ...p, postal_code: e.target.value }))}
                  required
                />
              </label>
              <label>
                Phone
                <input
                  type="tel"
                  value={newAddress.phone}
                  onChange={(e) => setNewAddress((p) => ({ ...p, phone: e.target.value }))}
                  required
                />
              </label>
            </div>
            <button type="submit" className="cart-primary-button" disabled={savingAddress}>
              {savingAddress ? 'Adding...' : 'Add Address'}
            </button>
          </form>
        </section>
      </div>
    </main>
  )
}

export default Profile
