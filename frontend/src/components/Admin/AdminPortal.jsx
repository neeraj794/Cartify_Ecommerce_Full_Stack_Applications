import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import Navbar from '../User/Navbar'
import Home from '../Home'

const Product = lazy(() => import('../Product'))
const ViewMore = lazy(() => import('../../pages/ViewMore'))
const AddProduct = lazy(() => import('./AddProduct'))
const Users = lazy(() => import('./Users'))
const AddUsers = lazy(() => import('./AddUsers'))
const Orders = lazy(() => import('../../pages/Orders'))
const AdminCoupons = lazy(() => import('../../pages/AdminCoupons'))

const PageFallback = () => (
  <main className="cart-page">
    <p className="cart-message">Loading...</p>
  </main>
)

const AdminPortal = () => {
  return (
    <>
      <Navbar />
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route element={<Home role="admin" />} path="/" />
          <Route element={<Product />} path="/products" />
          <Route element={<ViewMore />} path="/viewmore/:id" />
          <Route element={<AddProduct />} path="/addproducts" />
          <Route element={<AddProduct />} path="/editproduct/:id" />
          <Route element={<Users />} path="/users" />
          <Route element={<AddUsers />} path="/addusers" />
          <Route element={<Orders isAdmin />} path="/orders" />
          <Route element={<AdminCoupons />} path="/coupons" />
        </Routes>
      </Suspense>
    </>
  )
}

export default AdminPortal
