import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import Navbar from './Navbar'
import Home from '../Home'

const Product = lazy(() => import('../Product'))
const ViewMore = lazy(() => import('../../pages/ViewMore'))
const About = lazy(() => import('../../pages/About'))
const Carts = lazy(() => import('./Carts'))
const Orders = lazy(() => import('../../pages/Orders'))
const Wishlist = lazy(() => import('../../pages/Wishlist'))
const Profile = lazy(() => import('../../pages/Profile'))

const PageFallback = () => (
  <main className="cart-page">
    <p className="cart-message">Loading...</p>
  </main>
)

const Usersportal = () => {
  return (
    <>
      <Navbar />
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route element={<Home role="customer" />} path="/" />
          <Route element={<Product />} path="/products" />
          <Route element={<ViewMore />} path="/viewmore/:id" />
          <Route element={<About />} path="/about" />
          <Route element={<Carts />} path="/carts" />
          <Route element={<Orders />} path="/orders" />
          <Route element={<Wishlist />} path="/wishlist" />
          <Route element={<Profile />} path="/profile" />
        </Routes>
      </Suspense>
    </>
  )
}

export default Usersportal
