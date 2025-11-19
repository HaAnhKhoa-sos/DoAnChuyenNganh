import React, { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import AddressManager from './AddressManager'
import { useNavigate } from 'react-router-dom'

export default function CheckoutPage({ session }) {
  const [addresses, setAddresses] = useState([])
  const [selectedAddressId, setSelectedAddressId] = useState(null)
  const [cartItems, setCartItems] = useState([])
  const [paymentMethod, setPaymentMethod] = useState('cod')
  const navigate = useNavigate()

  const userId = session?.user?.id

  useEffect(() => {
    async function fetchAddresses() {
      if (!userId) return
      const { data, error } = await supabase
        .from('addresses')
        .select('*')
        .eq('user_id', userId)
        .order('is_default', { ascending: false })

      if (error) {
        console.error('❌ Lỗi khi lấy địa chỉ:', error)
        return
      }

      setAddresses(data || [])
      const defaultAddr = data?.find(a => a.is_default)
      if (defaultAddr) setSelectedAddressId(defaultAddr.id)
    }

    async function fetchCartItems() {
      if (!userId) return
      const { data, error } = await supabase
        .from('cart_items')
        .select('*')
        .eq('user_id', userId)

      if (error) {
        console.error('❌ Lỗi khi lấy giỏ hàng:', error)
        return
      }

      setCartItems(data || [])
    }

    fetchAddresses()
    fetchCartItems()
  }, [userId])

  async function placeOrder() {
    if (!selectedAddressId) {
      alert('❗ Vui lòng chọn địa chỉ giao hàng')
      return
    }

    if (cartItems.length === 0) {
      alert('🛒 Giỏ hàng trống')
      return
    }

    const selectedAddress = addresses.find(a => a.id === selectedAddressId)
    const totalAmount = cartItems.reduce((sum, item) => {
      const price = Number(item.price)
      const quantity = Number(item.quantity)
      return sum + price * quantity
    }, 0)

    const { data: orderData, error: orderError } = await supabase
      .from('orders')
      .insert([
        {
          user_id: userId,
          total_amount: totalAmount,
          shipping_address: selectedAddress.address_line,
          status: 'pending',
          payment_method: paymentMethod
        },
      ])
      .select()
      .single()

    if (orderError) {
      console.error('❌ Lỗi khi tạo đơn hàng:', orderError)
      alert('❌ Lỗi khi tạo đơn hàng')
      return
    }

    const orderId = orderData.id

    const orderItems = cartItems.map(item => ({
      order_id: orderId,
      product_id: item.product_id,
      size: item.size,
      quantity: Number(item.quantity),
      price: Number(item.price),
    }))

    const { error: itemsError } = await supabase.from('order_items').insert(orderItems)

    if (itemsError) {
      console.error('❌ Lỗi khi thêm sản phẩm vào đơn hàng:', itemsError)
      alert('❌ Lỗi khi thêm sản phẩm vào đơn hàng')
      return
    }

    const { error: clearError } = await supabase
      .from('cart_items')
      .delete()
      .eq('user_id', userId)

    if (clearError) {
      console.error('⚠️ Lỗi khi xóa giỏ hàng:', clearError)
      alert('✅ Đặt hàng thành công nhưng không xóa được giỏ hàng')
    } else {
      alert('✅ Đặt hàng thành công!')
    }

    navigate('/orders')
  }

  return (
    <div className="p-6 bg-white rounded shadow">
      <h2 className="text-xl font-semibold mb-4">🛒 Xác nhận đơn hàng</h2>

      <div className="mb-6">
        <h3 className="font-semibold mb-2">📍 Chọn địa chỉ giao hàng</h3>
        <div className="grid gap-3">
          {addresses.map(addr => (
            <label key={addr.id} className="border p-3 rounded flex items-start gap-2">
              <input
                type="radio"
                name="address"
                checked={selectedAddressId === addr.id}
                onChange={() => setSelectedAddressId(addr.id)}
              />
              <div>
                <p><strong>{addr.label}</strong> {addr.is_default && <span className="text-green-600">(Mặc định)</span>}</p>
                <p>{addr.recipient_name} - {addr.phone}</p>
                <p>{addr.address_line}</p>
              </div>
            </label>
          ))}
        </div>
      </div>

      <div className="mb-6">
        <h3 className="font-semibold mb-2">💳 Phương thức thanh toán</h3>
        <div className="grid gap-2">
          <label className="flex items-center gap-2">
            <input
              type="radio"
              name="payment"
              value="cod"
              checked={paymentMethod === 'cod'}
              onChange={() => setPaymentMethod('cod')}
            />
            Thanh toán khi nhận hàng (COD)
          </label>
          <label className="flex items-center gap-2">
            <input
              type="radio"
              name="payment"
              value="bank"
              checked={paymentMethod === 'bank'}
              onChange={() => setPaymentMethod('bank')}
            />
            Chuyển khoản ngân hàng
          </label>
          <label className="flex items-center gap-2">
            <input
              type="radio"
              name="payment"
              value="wallet"
              checked={paymentMethod === 'wallet'}
              onChange={() => setPaymentMethod('wallet')}
            />
            Ví điện tử (Momo, ZaloPay…)
          </label>
        </div>
      </div>

      <button
        onClick={placeOrder}
        className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
      >
        ✅ Đặt hàng
      </button>

      <hr className="my-6" />
      <AddressManager
        session={session}
        selectedAddressId={selectedAddressId}
        setSelectedAddressId={setSelectedAddressId}
      />
    </div>
  )
}
