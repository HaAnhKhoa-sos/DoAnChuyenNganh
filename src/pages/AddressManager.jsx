import React, { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'

export default function AddressManager({ session, selectedAddressId, setSelectedAddressId }) {
  const [addresses, setAddresses] = useState([])
  const [newAddress, setNewAddress] = useState({
    label: '',
    recipient_name: '',
    phone: '',
    address_line: '',
  })

  const userId = session?.user?.id // ✅ dùng uuid từ Supabase Auth

  // Lấy danh sách địa chỉ
  useEffect(() => {
    async function fetchAddresses() {
      if (!userId) return
      const { data } = await supabase
        .from('addresses')
        .select('*')
        .eq('user_id', userId)
        .order('is_default', { ascending: false })
      setAddresses(data || [])

      // Nếu chưa chọn địa chỉ nào, chọn mặc định
      if (!selectedAddressId) {
        const defaultAddr = data?.find(a => a.is_default)
        if (defaultAddr) setSelectedAddressId(defaultAddr.id)
      }
    }

    fetchAddresses()
  }, [userId])

  // Thêm địa chỉ mới
  async function addAddress() {
    if (!userId) return
    const { error } = await supabase.from('addresses').insert([
      {
        user_id: userId, // ✅ đúng kiểu uuid
        ...newAddress,
      },
    ])
    if (error) {
      console.error('❌ Lỗi khi thêm địa chỉ:', error)
      alert('❌ Không thể thêm địa chỉ')
    } else {
      setNewAddress({ label: '', recipient_name: '', phone: '', address_line: '' })
      await refresh()
    }
  }

  // Xóa địa chỉ
  async function deleteAddress(id) {
    const { error } = await supabase.from('addresses').delete().eq('id', id)
    if (error) alert('❌ Lỗi khi xóa địa chỉ')
    else await refresh()
  }

  // Đặt địa chỉ mặc định
  async function setDefault(id) {
    if (!userId) return

    await supabase
      .from('addresses')
      .update({ is_default: false })
      .eq('user_id', userId)

    await supabase
      .from('addresses')
      .update({ is_default: true })
      .eq('id', id)

    setSelectedAddressId(id)
    await refresh()
  }

  async function refresh() {
    const { data } = await supabase
      .from('addresses')
      .select('*')
      .eq('user_id', userId)
      .order('is_default', { ascending: false })
    setAddresses(data || [])
  }

  return (
    <div className="bg-white shadow p-6 rounded mb-6">
      <h3 className="text-lg font-semibold mb-4">📍 Quản lý địa chỉ giao hàng</h3>

      <div className="grid md:grid-cols-2 gap-4 mb-6">
        {addresses.map(addr => (
          <div key={addr.id} className="border p-4 rounded relative">
            <p><strong>{addr.label}</strong> {addr.is_default && <span className="text-green-600">(Mặc định)</span>}</p>
            <p>{addr.recipient_name} - {addr.phone}</p>
            <p>{addr.address_line}</p>

            <div className="mt-2 flex gap-2">
              {!addr.is_default && (
                <button
                  onClick={() => setDefault(addr.id)}
                  className="text-sm text-blue-600 underline"
                >
                  Đặt làm mặc định
                </button>
              )}
              <button
                onClick={() => deleteAddress(addr.id)}
                className="text-sm text-red-600 underline"
              >
                Xóa
              </button>
            </div>
          </div>
        ))}
      </div>

      <h4 className="font-semibold mb-2">➕ Thêm địa chỉ mới</h4>
      <div className="grid gap-3">
        <input
          className="border p-2 rounded"
          placeholder="Tên gợi nhớ (VD: Nhà riêng)"
          value={newAddress.label}
          onChange={e => setNewAddress({ ...newAddress, label: e.target.value })}
        />
        <input
          className="border p-2 rounded"
          placeholder="Tên người nhận"
          value={newAddress.recipient_name}
          onChange={e => setNewAddress({ ...newAddress, recipient_name: e.target.value })}
        />
        <input
          className="border p-2 rounded"
          placeholder="Số điện thoại"
          value={newAddress.phone}
          onChange={e => setNewAddress({ ...newAddress, phone: e.target.value })}
        />
        <textarea
          className="border p-2 rounded"
          placeholder="Địa chỉ chi tiết"
          value={newAddress.address_line}
          onChange={e => setNewAddress({ ...newAddress, address_line: e.target.value })}
        />
        <button
          onClick={addAddress}
          className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
        >
          💾 Lưu địa chỉ
        </button>
      </div>
    </div>
  )
}
