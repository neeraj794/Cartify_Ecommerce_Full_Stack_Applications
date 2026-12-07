import { lazy, Suspense } from 'react'
import './index.css'
import { Navigate, Route, Routes } from 'react-router'
import { ToastContainer } from 'react-toastify'
import Landingpage from './components/Landingpage'
import Footer from './components/Footer'
import { useAuth } from './context/authContext'
import { useTheme } from './context/themeContext'

const AdminPortal = lazy(() => import('./components/Admin/AdminPortal'))
const Usersportal = lazy(() => import('./components/User/Usersportal'))
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'))
const Pagenotfound = lazy(() => import('./components/Pagenotfound'))

const RouteLoader = () => (
  <main className="cart-page flex items-center justify-center">
    <p className="cart-message text-base font-semibold tracking-wide">Loading...</p>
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
    <div className="app-shell min-h-screen flex flex-col">
      <div className="app-main flex-1 flex flex-col">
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
      </div>
      <Footer />
      <ToastContainer position="bottom-right" autoClose={1800} theme={theme} />
    </div>
  )
}

export default App
