import { lazy, Suspense } from 'react'
import './App.css'
import './theme.css'
import { Navigate, Route, Routes } from 'react-router'
import { ToastContainer } from 'react-toastify'
import Landingpage from './components/Landingpage'
import { useAuth } from './context/authContext'
import { useTheme } from './context/themeContext'

const AdminPortal = lazy(() => import('./components/Admin/AdminPortal'))
const Usersportal = lazy(() => import('./components/User/Usersportal'))
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'))
const Pagenotfound = lazy(() => import('./components/Pagenotfound'))

const RouteLoader = () => (
  <main className="cart-page">
    <p className="cart-message">Loading...</p>
  </main>
)

const ProtectedRoute = ({ requireAdmin = false, children }) => {
  const { isAuthenticated, isAdmin, checkingAuth } = useAuth()

  if (checkingAuth) {
    return <RouteLoader />
  }
  if (!isAuthenticated) {
    return <Navigate to="/" replace />
  }
  if (requireAdmin && !isAdmin) {
    return <Navigate to="/usersportal/" replace />
  }
  return children
}

const App = () => {
  const { theme } = useTheme()

  return (
    <>
      <Suspense fallback={<RouteLoader />}>
        <Routes>
          <Route element={<Landingpage />} path="/" />
          <Route
            element={
              <ProtectedRoute requireAdmin>
                <AdminPortal />
              </ProtectedRoute>
            }
            path="/adminportal/*"
          />
          <Route
            element={
              <ProtectedRoute>
                <Usersportal />
              </ProtectedRoute>
            }
            path="/usersportal/*"
          />
          <Route element={<ForgotPassword />} path="/forget" />
          <Route element={<Pagenotfound />} path="/*" />
        </Routes>
      </Suspense>
      <ToastContainer position="bottom-right" autoClose={1800} theme={theme} />
    </>
  )
}

export default App
