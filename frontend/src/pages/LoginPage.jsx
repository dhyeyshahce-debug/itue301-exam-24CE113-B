import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../lib/api'
import { useAuth } from '../context/useAuth'

// Login and patient registration share one focused form and expose demo credentials for quick evaluation.
export default function LoginPage() {
  const [tab, setTab] = useState('login')
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  // Submit credentials to the matching public endpoint and send each role to its own landing page.
  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      const { data } = await api.post(
        tab === 'login' ? '/auth/login' : '/auth/register',
        tab === 'login' ? { email: form.email, password: form.password } : form,
      )
      if (tab === 'register') {
        setTab('login')
        setForm((current) => ({ ...current, password: '' }))
        return
      }
      login(data.user, data.token)
      navigate(data.user.role === 'doctor' ? '/doctor' : '/book')
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to connect. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  // Quick-fill buttons set demo account credentials without bypassing the normal login flow.
  function fillDemo(email, password) {
    setTab('login')
    setForm((current) => ({ ...current, email, password }))
    setError('')
  }

  return (
    <section className="auth-layout">
      <div className="auth-intro">
        <p className="eyebrow">YOUR HEALTH, ON YOUR SCHEDULE</p>
        <h1>Better care starts with a simpler booking.</h1>
        <p>Find the right specialist, choose a time that works, and keep every visit in one place.</p>
        <div className="trust-row"><span>✓ Trusted specialists</span><span>✓ Easy scheduling</span></div>
      </div>
      <div className="panel auth-panel">
        <div className="tab-row" role="tablist" aria-label="Account access">
          <button className={tab === 'login' ? 'tab active' : 'tab'} onClick={() => setTab('login')}>Login</button>
          <button className={tab === 'register' ? 'tab active' : 'tab'} onClick={() => setTab('register')}>Register</button>
        </div>
        <h2>{tab === 'login' ? 'Welcome back' : 'Create your account'}</h2>
        <p className="muted">{tab === 'login' ? 'Sign in to manage your care.' : 'Join MediSlot to book your first visit.'}</p>
        <form className="form-stack" onSubmit={handleSubmit}>
          {tab === 'register' && (
            <>
              <label>Full name<input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
              <label>Phone number<input required pattern="\d{10}" title="Enter exactly 10 digits" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></label>
            </>
          )}
          <label>Email address<input required type="email" autoComplete="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
          <label>Password<input required type="password" autoComplete={tab === 'login' ? 'current-password' : 'new-password'} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} /></label>
          {error && <p className="error-message" role="alert">{error}</p>}
          {tab === 'register' && <p className="form-hint">Registration creates a patient account.</p>}
          <button className="button button-primary button-full" disabled={busy}>{busy ? 'Please wait…' : tab === 'login' ? 'Sign in' : 'Create account'}</button>
        </form>
        {tab === 'login' && (
          <div className="demo-box">
            <span className="demo-title">QUICK DEMO ACCESS</span>
            <button type="button" className="demo-button" onClick={() => fillDemo('patient@medislot.com', 'Patient@123')}>
              <span>Patient</span><span>Fill demo details ↗</span>
            </button>
            <button type="button" className="demo-button" onClick={() => fillDemo('doctor@medislot.com', 'Doctor@123')}>
              <span>Doctor</span><span>Fill demo details ↗</span>
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
