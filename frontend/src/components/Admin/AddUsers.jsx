import { useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'react-toastify'
import api from '../../api/client'

const AddUsers = () => {
  const navigate = useNavigate()
  const [confirmPassword, setConfirmPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [formdata, setFormData] = useState({
    firstname: '',
    surname: '',
    phone: '',
    email: '',
    password: '',
    dob: '',
    place: '',
  })

  const handleInput = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (formdata.password !== confirmPassword) {
      toast.error('Passwords do not match')
      return
    }

    setSubmitting(true)
    try {
      await api.post('/users/', {
        ...formdata,
        dob: formdata.dob || null,
      })
      setFormData({
        firstname: '',
        surname: '',
        phone: '',
        email: '',
        password: '',
        dob: '',
        place: '',
      })
      setConfirmPassword('')
      toast.success('User is registered')
      navigate('/adminportal/users')
    } catch (error) {
      const data = error?.response?.data
      const msg =
        data?.email?.[0] ||
        data?.password?.[0] ||
        data?.detail ||
        'Unable to register user'
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="add-users w-full flex flex-col items-center">
      <div className="head flex items-center justify-between">
        <h1>Add Users Details</h1>
        <button type="button" onClick={() => navigate('/adminportal/users')}>
          Close
        </button>
      </div>
      <div className="form-box">
        <form onSubmit={handleSubmit}>
          <label>
            User Name :
            <input
              type="text"
              name="firstname"
              value={formdata.firstname}
              placeholder="Enter First Name"
              onChange={handleInput}
              required
            />
            <input
              type="text"
              name="surname"
              value={formdata.surname}
              placeholder="Enter Last Name"
              onChange={handleInput}
              required
            />
          </label>
          <label>
            Contact Number :
            <input
              type="tel"
              name="phone"
              value={formdata.phone}
              placeholder="Enter 10-digit Number"
              pattern="[6-9]{1}[0-9]{9}"
              onChange={handleInput}
              required
            />
          </label>
          <label>
            Email Address :
            <input
              type="email"
              name="email"
              value={formdata.email}
              placeholder="Enter Email Address"
              onChange={handleInput}
              required
            />
          </label>
          <label>
            Password :
            <input
              type="password"
              name="password"
              value={formdata.password}
              placeholder="Enter password (min 6 chars)"
              autoComplete="new-password"
              minLength={6}
              onChange={handleInput}
              required
            />
          </label>
          <label>
            Confirm Password :
            <input
              type="password"
              name="confirmPassword"
              value={confirmPassword}
              placeholder="Confirm password"
              autoComplete="new-password"
              minLength={6}
              onChange={(event) => setConfirmPassword(event.target.value)}
              required
            />
          </label>
          <label>
            Date of Birth :
            <input
              type="date"
              name="dob"
              value={formdata.dob}
              onChange={handleInput}
              required
            />
          </label>
          <label>
            Place :
            <input
              type="text"
              name="place"
              value={formdata.place}
              placeholder="Enter city / place"
              onChange={handleInput}
              required
            />
          </label>
          <button type="submit" disabled={submitting}>
            {submitting ? 'Adding...' : 'Add Users'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default AddUsers
