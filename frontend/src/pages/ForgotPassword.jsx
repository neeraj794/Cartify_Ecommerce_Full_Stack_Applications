import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'react-toastify'
import api from '../api/client'
import ThemeToggle from '../components/ThemeToggle'
import cartifyLogo from '../assets/images/cartify_logo.png'

const ForgotPassword = () => {
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [devCodeHint, setDevCodeHint] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleRequestCode = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const res = await api.post('/auth/forgot-password/', { email: email.trim() })
      if (res.data.reset_code) {
        setDevCodeHint(res.data.reset_code)
      }
      toast.success('Verification code generated')
      setStep(2)
    } catch (error) {
      toast.error(error?.response?.data?.detail || 'Unable to generate reset code')
    } finally {
      setSubmitting(false)
    }
  }

  const handleResetPassword = async (e) => {
    e.preventDefault()
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match')
      return
    }
    setSubmitting(true)
    try {
      await api.post('/auth/reset-password/', {
        email: email.trim(),
        code: code.trim(),
        new_password: newPassword,
      })
      toast.success('Password reset successfully! Please sign in.')
      navigate('/')
    } catch (error) {
      toast.error(error?.response?.data?.detail || 'Failed to reset password')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="landing-page flex items-center justify-center w-full">
      <ThemeToggle variant="floating" />
      <div className="landing-auth-panel forgot-shell flex flex-col justify-center">
        <div className="landing-brand-logo forgot-logo">
          <img src={cartifyLogo} alt="Cartify" />
        </div>
        <div className="form-box">
          {step === 1 ? (
            <form onSubmit={handleRequestCode}>
              <h2>Reset Password</h2>
              <p className="forgot-subtitle">
                Enter your registered Cartify email to receive a 6-digit verification code.
              </p>
              <input
                type="email"
                name="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <button type="submit" disabled={submitting}>
                {submitting ? 'SENDING CODE...' : 'SEND RESET CODE'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleResetPassword}>
              <h2>Enter Verification Code</h2>
              {devCodeHint && (
                <p className="reset-code-hint">
                  Local dev code: <strong>{devCodeHint}</strong>
                </p>
              )}
              <input
                type="text"
                name="code"
                placeholder="6-digit verification code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                maxLength={6}
                required
              />
              <input
                type="password"
                name="newPassword"
                placeholder="New password (min 6 chars)"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                minLength={6}
                required
              />
              <input
                type="password"
                name="confirmPassword"
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                minLength={6}
                required
              />
              <button type="submit" disabled={submitting}>
                {submitting ? 'UPDATING...' : 'RESET PASSWORD'}
              </button>
            </form>
          )}
        </div>
        <div className="forgot-password">
          <Link to="/">Back to Login</Link>
        </div>
      </div>
    </div>
  )
}

export default ForgotPassword
