import React, { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import ProductCard from '../components/ProductCard'
import { Link } from 'react-router-dom'

export default function Cart({ session }) {
  const [cartItems, setCartItems] = useState([])

  useEffect(() => {
    const fetchCart = async () => {
      const { data, error } = await supabase
        .from('cart_items')
        .select('id, product_id, size, quantity, products (id, name, description, price, image_url)')
        .eq('user_id', session.user.id)

      if (error) {
        console.error('Lỗi khi lấy giỏ hàng:', error.message)
        return
      }

      setCartItems(data || [])
    }

    fetchCart()
  }, [session])

  return (
    <div>
      <h3 className="text-lg font-semibold mb-4">🛒 Giỏ hàng của bạn</h3>
      <div className="grid grid-cols-1 gap-4">
        {cartItems.map(item => (
          <div key={item.id} className="bg-white shadow rounded p-4 flex items-center justify-between">
            <ProductCard product={item.products} currentUserId={session.user.id} />
            <div className="text-sm text-gray-600">
              Size: <strong>{item.size}</strong> | Số lượng: <strong>{item.quantity}</strong>
            </div>
            <Link
              to={`/checkout`}
              className="px-3 py-1 bg-green-500 text-white rounded hover:bg-green-600 text-sm"
            >
              ✅ Thanh toán
            </Link>
          </div>
        ))}
      </div>
    </div>
  )
}
