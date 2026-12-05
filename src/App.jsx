import { Component, lazy, Suspense, useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import StoreLayout from './components/StoreLayout'
import Spinner from './components/Spinner'
import Home from './pages/Home'
import Products from './pages/Products'
import ProductDetails from './pages/ProductDetails'
import Cart from './pages/Cart'
import Checkout from './pages/Checkout'
import OrderConfirmation from './pages/OrderConfirmation'
import About from './pages/About'
import Contact from './pages/Contact'
import Offers from './pages/Offers'
import OfferDetails from './pages/OfferDetails'
import NotFound from './pages/NotFound'

// Admin is code-split so customers never download it
const AdminApp = lazy(() => import('./admin/AdminApp'))

function ScrollTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

class ErrorBoundary extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) {
    return { error }
  }
  componentDidCatch(error) {
    console.error(error)
  }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="grid min-h-screen place-items-center bg-cream p-6 text-center">
        <div>
          <img src="/logo.png" alt="MK" className="mx-auto mb-4 h-20" />
          <h1 className="font-display text-2xl font-bold">حصلت مشكلة غير متوقعة</h1>
          <button className="btn-gold mt-5" onClick={() => (window.location.href = '/')}>ارجع للرئيسية</button>
        </div>
      </div>
    )
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <ScrollTop />
      <Routes>
        <Route
          path="/admin/*"
          element={
            <Suspense fallback={<Spinner full />}>
              <AdminApp />
            </Suspense>
          }
        />
        <Route element={<StoreLayout />}>
          <Route index element={<Home />} />
          <Route path="products" element={<Products />} />
          <Route path="offers" element={<Offers />} />
          <Route path="offer/:slug" element={<OfferDetails />} />
          <Route path="category/:slug" element={<Products />} />
          <Route path="product/:slug" element={<ProductDetails />} />
          <Route path="cart" element={<Cart />} />
          <Route path="checkout" element={<Checkout />} />
          <Route path="order/:number" element={<OrderConfirmation />} />
          <Route path="about" element={<About />} />
          <Route path="contact" element={<Contact />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </ErrorBoundary>
  )
}
