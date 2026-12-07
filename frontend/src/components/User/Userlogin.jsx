import { useState } from 'react'
import { useNavigate } from 'react-router'
import PersonAddIcon from '@mui/icons-material/PersonAdd'
import LoginIcon from '@mui/icons-material/Login'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import { toast } from 'react-toastify'
import { useAuth } from '../../context/authContext'

const Userlogin = () => {
  const navigate = useNavigate()
  const { login, register } = useAuth()
  const [isRegisterMode, setIsRegisterMode] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errormsz, setErrorMsz] = useState('')

  const [formdata, setFormData] = useState({
    firstname: '',
    surname: '',
    phone: '',
    place: '',
    dob: '',
    email: '',
    password: '',
  })

  const handleInput = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setErrorMsz('')
    setSubmitting(true)
    try {
      if (isRegisterMode) {
        await register({
          firstname: formdata.firstname.trim(),
          surname: formdata.surname.trim(),
          phone: formdata.phone.trim(),
          place: formdata.place.trim(),
          dob: formdata.dob || null,
          email: formdata.email.trim(),
          password: formdata.password,
        })
        toast.success('Account created! Welcome to Cartify')
        navigate('/usersportal/')
      } else {
        await login({
          email: formdata.email.trim(),
          password: formdata.password,
          portal: 'customer',
        })
        toast.success('Login successful')
        navigate('/usersportal/')
      }
    } catch (error) {
      const data = error?.response?.data
      const msg =
        data?.detail ||
        data?.email?.[0] ||
        data?.password?.[0] ||
        'Authentication failed. Please check your details.'
      setErrorMsz(msg)
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col w-full">
      <h2 className="font-display">{isRegisterMode ? 'Create Account' : 'User Login'}</h2>
      {isRegisterMode && (
        <div className="auth-row">
          <input
            type="text"
            name="firstname"
            value={formdata.firstname}
            placeholder="First name"
            onChange={handleInput}
            required
          />
          <input
            type="text"
            name="surname"
            value={formdata.surname}
            placeholder="Last name"
            onChange={handleInput}
            required
          />
        </div>
      )}
      {isRegisterMode && (
        <div className="auth-row">
          <input
            type="tel"
            name="phone"
            value={formdata.phone}
            placeholder="Phone (10 digits)"
            pattern="[0-9]{10}"
            onChange={handleInput}
            required
          />
          <input
            type="text"
            name="place"
            value={formdata.place}
            placeholder="City / Place"
            onChange={handleInput}
            required
          />
        </div>
      )}
      <input
        type="email"
        name="email"
        value={formdata.email}
        placeholder="Enter user email"
        onChange={handleInput}
        required
      />
      <input
        type="password"
        name="password"
        value={formdata.password}
        placeholder={isRegisterMode ? 'Create password (min 6 chars)' : 'Enter user password'}
        minLength={isRegisterMode ? 6 : undefined}
        onChange={handleInput}
        required
      />
      {errormsz && <p className="auth-error">{errormsz}</p>}
      <button type="submit" disabled={submitting}>
        {submitting
          ? 'PLEASE WAIT...'
          : isRegisterMode
            ? 'SIGN UP'
            : 'USER LOGIN'}
      </button>

      <div className="auth-divider">
        <span>{isRegisterMode ? 'Already have an account?' : 'New to Cartify?'}</span>
      </div>

      <button
        type="button"
        className="auth-switch-card-btn"
        onClick={() => {
          setIsRegisterMode((prev) => !prev)
          setErrorMsz('')
        }}
      >
        <span className="auth-switch-card-btn__left">
          {isRegisterMode ? <LoginIcon fontSize="small" /> : <PersonAddIcon fontSize="small" />}
          <span>{isRegisterMode ? 'Sign in to existing account' : 'Create account'}</span>
        </span>
        <ArrowForwardIcon fontSize="small" className="auth-switch-card-btn__arrow" />
      </button>
    </form>
  )
}

export default Userlogin
