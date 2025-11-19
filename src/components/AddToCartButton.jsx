import React, { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'

export default function AddToCartButton({ product, selectedSize, quantity = 1 }) {
  const [session, setSession] = useState(null)

  useEffect(() => {
    const getSession = async () => {
      const { data, error } = await supabase.auth.getSession()
      if (error) {
        console.error('❌ Lỗi khi lấy session:', error)
        return
      }
      setSession(data?.session)
    }
    getSession()
  }, [])

  const handleAddToCart = async () => {
    if (!session) {
      alert('🔒 Bạn cần đăng nhập để thêm vào giỏ hàng')
      return
    }

    if (!selectedSize) {
      alert('👟 Vui lòng chọn size trước khi thêm vào giỏ hàng')
      return
    }

    const payload = {
      user_id: session.user.id, // uuid từ Supabase Auth
      product_id: product.id,   // integer từ bảng products
      size: selectedSize,
      quantity: Number(quantity),
      price: Number(product.price),
    }

    // ✅ Kiểm tra dữ liệu đầu vào
    if (!payload.product_id || isNaN(payload.price) || isNaN(payload.quantity)) {
      console.warn('⚠️ Dữ liệu không hợp lệ:', payload)
      alert('❌ Dữ liệu sản phẩm không hợp lệ')
      return
    }

    console.log('🛒 Dữ liệu gửi lên:', payload)

    const { error } = await supabase.from('cart_items').insert([payload])

    if (error) {
      console.error('❌ Lỗi khi thêm vào giỏ hàng:', error)
      alert(`❌ Thêm vào giỏ hàng thất bại: ${error.message}`)
    } else {
      alert('✅ Đã thêm vào giỏ hàng!')
    }
  }

  return (
    <button
      onClick={handleAddToCart}
      className="mt-4 px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
    >
      🛒 Thêm vào giỏ hàng
    </button>
  )
}
