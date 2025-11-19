import React from 'react'
import { supabase } from '../lib/supabaseClient'

export default function ConfirmOrderButton({ orderId }) {
  const handleConfirmOrder = async () => {
    if (!orderId) return

    // 1. Lấy danh sách sản phẩm trong đơn hàng
    const { data: items, error: itemsError } = await supabase
      .from('order_items')
      .select('product_id, quantity')
      .eq('order_id', orderId)

    if (itemsError) {
      console.error('❌ Lỗi khi lấy sản phẩm trong đơn:', itemsError)
      alert('❌ Không thể xác nhận đơn hàng')
      return
    }

    // 2. Trừ tồn kho từng sản phẩm
    for (const item of items) {
      const { data: product, error: productError } = await supabase
        .from('products')
        .select('stock')
        .eq('id', item.product_id)
        .single()

      if (productError || product == null) {
        console.warn(`⚠️ Không tìm thấy sản phẩm ID ${item.product_id}`)
        continue
      }

      const newStock = product.stock - item.quantity

      await supabase
        .from('products')
        .update({ stock: newStock })
        .eq('id', item.product_id)
    }

    // 3. Cập nhật trạng thái đơn hàng
    const { error: updateError } = await supabase
      .from('orders')
      .update({ status: 'confirmed' })
      .eq('id', orderId)

    if (updateError) {
      console.error('❌ Lỗi khi cập nhật trạng thái đơn:', updateError)
      alert('❌ Không thể cập nhật trạng thái đơn hàng')
    } else {
      alert('✅ Đơn hàng đã được xác nhận và tồn kho đã cập nhật!')
    }
  }

  return (
    <button
      onClick={handleConfirmOrder}
      className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
    >
      ✅ Xác nhận đơn hàng
    </button>
  )
}
