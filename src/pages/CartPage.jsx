import React, { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'

export default function CartPage({ session }) {
  const [cartItems, setCartItems] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchCart = async () => {
      if (!session) return

      const { data, error } = await supabase
        .from('cart_items')
        .select(`
          id,
          quantity,
          size,
          price,
          product:products(id, name, image_url)
        `)
        .eq('user_id', session.user.id)

      if (error) {
        console.error('❌ Lỗi khi lấy giỏ hàng:', error)
      } else {
        setCartItems(data || [])
      }

      setLoading(false)
    }

    fetchCart()
  }, [session])

  const handleCheckout = async () => {
    if (cartItems.length === 0) return

    const total = cartItems.reduce((sum, item) => {
      const price = Number(item.price)
      const quantity = Number(item.quantity)
      return sum + price * quantity
    }, 0)

    const { error } = await supabase.from('orders').insert([
      {
        user_id: session.user.id,
        total_amount: total,
        status: 'pending',
      },
    ])

    if (error) {
      console.error('❌ Lỗi khi tạo đơn hàng:', error)
      alert('Thanh toán thất bại!')
    } else {
      await supabase.from('cart_items').delete().eq('user_id', session.user.id)
      setCartItems([])
      alert('✅ Đặt hàng thành công!')
    }
  }

  if (!session) {
    return <p className="text-center mt-10">🔒 Vui lòng đăng nhập để xem giỏ hàng</p>
  }

  if (loading) {
    return <p className="text-center mt-10">⏳ Đang tải giỏ hàng...</p>
  }

  if (cartItems.length === 0) {
    return <p className="text-center mt-10">🛒 Giỏ hàng của bạn đang trống</p>
  }

  const totalPrice = cartItems.reduce((sum, item) => {
    const price = Number(item.price)
    const quantity = Number(item.quantity)
    return sum + price * quantity
  }, 0)

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-4">🛍️ Giỏ hàng của bạn</h1>
      <div className="space-y-4">
        {cartItems.map((item) => (
          <div
            key={item.id}
            className="flex items-center justify-between border p-4 rounded"
          >
            <div className="flex items-center gap-4">
              <img
                src={item.product?.image_url}
                alt={item.product?.name}
                className="w-24 h-24 object-cover rounded"
              />
              <div>
                <h2 className="font-semibold">{item.product?.name}</h2>
                <p className="text-sm text-gray-600">Size: {item.size}</p>
                <p className="text-sm text-gray-600">Số lượng: {item.quantity}</p>
              </div>
            </div>
            <p className="text-pink-600 font-bold">
              {(Number(item.price) * Number(item.quantity)).toLocaleString()}₫
            </p>
          </div>
        ))}
      </div>

      <div className="mt-6 flex justify-between items-center border-t pt-4">
        <p className="text-xl font-semibold">Tổng cộng:</p>
        <p className="text-2xl text-pink-600 font-bold">
          {totalPrice.toLocaleString()}₫
        </p>
      </div>

      <button
        onClick={handleCheckout}
        className="mt-6 w-full bg-blue-600 text-white py-3 rounded hover:bg-blue-700"
      >
        💳 Thanh toán
      </button>
    </div>
  )
}
