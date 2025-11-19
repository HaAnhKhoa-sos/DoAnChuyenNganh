import React, { useEffect, useState } from 'react'
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import Navbar from '../components/Navbar'
import Auth from './Auth'
import Profile from './Profile'
import Cart from './Cart'
import ProductByCategory from './ProductByCategory'
import ProductDetail from './ProductDetail'
import Maintenance from './Maintenance'
import CategoryList from './CategoryList'
import ProductFilter from './ProductFilter'
import CheckoutPage from './CheckoutPage'
import OrderHistory from './OrderHistory'

// Admin pages
import AdminLayout from '../Admin/AdminLayout'
import AdminDashboard from '../Admin/AdminDashboard'
import UserList from '../Admin/UserList'
import OrderList from '../Admin/OrderList'
import ProductList from '../Admin/ProductList'
import ProductSizes from '../Admin/ProductSizes'

// Chatbot
import ChatbotWidget from '../components/ChatbotWidget'

const isMaintenanceMode = false

// Vỏ layout cho các trang user (thu hẹp max-width)
function PublicShell({ children }) {
  return (
    <main className="max-w-3xl mx-auto p-4">
      {children}
    </main>
  )
}

// Wrapper bắt đăng nhập cho các route cần bảo vệ
function RequireAuth({ session, children }) {
  if (!session) {
    return <Navigate to="/login" replace />
  }
  return children
}

export default function App() {
  const [session, setSession] = useState(null)
  const [role, setRole] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    const getSessionAndRole = async () => {
      const { data } = await supabase.auth.getSession()
      setSession(data.session)

      if (data.session?.user?.id) {
        const { data: userData } = await supabase
          .from('users')
          .select('role')
          .eq('auth_id', data.session.user.id)
          .single()

        setRole(userData?.role ?? null)

        // Nếu đang ở /login mà đã đăng nhập thì đẩy về trang phù hợp
        if (window.location.pathname === '/login') {
          navigate(userData?.role === 'admin' ? '/admin' : '/products', {
            replace: true,
          })
        }
      } else {
        setRole(null)
      }
    }

    getSessionAndRole()

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession(session)
        if (!session) {
          setRole(null)
        }
      }
    )

    return () => listener?.subscription?.unsubscribe()
  }, [navigate])

  if (isMaintenanceMode) {
    return (
      <div className="min-h-screen bg-gray-100">
        <Navbar session={session} />
        <Maintenance />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar session={session} />

      <Routes>
        {/* ✅ PUBLIC ROUTES – ai cũng xem được */}
        <Route
          path="/products"
          element={
            <PublicShell>
              <ProductFilter />
            </PublicShell>
          }
        />
        <Route
          path="/product/:id"
          element={
            <PublicShell>
              <ProductDetail session={session} />
            </PublicShell>
          }
        />
        <Route
          path="/category/:id"
          element={
            <PublicShell>
              <ProductByCategory />
            </PublicShell>
          }
        />
        <Route
          path="/categories"
          element={
            <PublicShell>
              <CategoryList />
            </PublicShell>
          }
        />
        <Route
          path="/login"
          element={
            <PublicShell>
              <Auth />
            </PublicShell>
          }
        />

        {/* ✅ USER ROUTES – bắt buộc đăng nhập */}
        <Route
          path="/cart"
          element={
            <RequireAuth session={session}>
              <PublicShell>
                <Cart session={session} />
              </PublicShell>
            </RequireAuth>
          }
        />
        <Route
          path="/profile"
          element={
            <RequireAuth session={session}>
              <PublicShell>
                <Profile session={session} />
              </PublicShell>
            </RequireAuth>
          }
        />
        <Route
          path="/orders"
          element={
            <RequireAuth session={session}>
              <PublicShell>
                <OrderHistory session={session} />
              </PublicShell>
            </RequireAuth>
          }
        />
        <Route
          path="/checkout"
          element={
            <RequireAuth session={session}>
              <PublicShell>
                <CheckoutPage session={session} />
              </PublicShell>
            </RequireAuth>
          }
        />

        {/* ✅ ADMIN ROUTES */}
        {session && role === 'admin' ? (
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="users" element={<UserList />} />
            <Route path="orders" element={<OrderList />} />
            <Route path="products" element={<ProductList />} />
            <Route path="products/:id/sizes" element={<ProductSizes />} />
          </Route>
        ) : (
          // Nếu không phải admin mà cố vào /admin → đá ra products
          <Route path="/admin/*" element={<Navigate to="/products" replace />} />
        )}

        {/* ✅ Mặc định: về /products */}
        <Route path="*" element={<Navigate to="/products" replace />} />
      </Routes>

      {/* Chatbot nổi trên mọi trang */}
      <ChatbotWidget />
    </div>
  )
}
