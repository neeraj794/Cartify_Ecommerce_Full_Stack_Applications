import { useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'react-toastify'
import { useAuth } from '../../context/authContext'

const Adminlogin = () => {
  const [formdata, setFormData] = useState({ email: '', password: '' })
  const [errormsz, setErrorMsz] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const navigate = useNavigate()
  const { login } = useAuth()

  const handleInput = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMsz('')
    setSubmitting(true)
    try {
      await login({
        email: formdata.email.trim(),
        password: formdata.password,
        portal: 'admin',
      })
      toast.success('Admin login successful')
      setFormData({ email: '', password: '' })
      navigate('/adminportal/')
    } catch (error) {
      const msg = error?.response?.data?.detail || 'Invalid admin credentials'
      setErrorMsz(msg)
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col w-full">
      <h2 className="font-display">Admin Login</h2>
      <input
        type="email"
        name="email"
        placeholder="Enter admin email"
        onChange={handleInput}
        value={formdata.email}
        required
      />
      <input
        type="password"
        name="password"
        placeholder="Enter admin password"
        onChange={handleInput}
        value={formdata.password}
        required
      />
      {errormsz && <p className="auth-error">{errormsz}</p>}
      <button type="submit" disabled={submitting}>
        {submitting ? 'SIGNING IN...' : 'ADMIN LOGIN'}
      </button>
    </form>
  )
}

export default Adminlogin
