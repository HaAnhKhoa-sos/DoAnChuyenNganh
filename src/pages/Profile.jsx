import React, { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'

export default function Profile({ session }) {
  const email = session.user.email
  const [userData, setUserData] = useState({
    name: '',
    phone: '',
    address: '',
    avatar_url: '',
  })

  const [userId, setUserId] = useState(null)

  useEffect(() => {
    ;(async () => {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('email', email)
        .single()

      if (data) {
        setUserData({
          name: data.name || '',
          phone: data.phone || '',
          address: data.address || '',
          avatar_url: data.avatar_url || '',
        })
        setUserId(data.id)
      }
    })()
  }, [email])

  async function save() {
    if (!userId) return
    const { error } = await supabase
      .from('users')
      .update(userData)
      .eq('id', userId)

    if (error) alert(error.message)
    else alert('✅ Đã lưu thông tin người dùng')
  }

  function handleAvatarUpload(e) {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = () => {
      const base64 = reader.result
      setUserData(p => ({ ...p, avatar_url: base64 }))
    }
    reader.readAsDataURL(file)
  }

  return (
    <div className="bg-white shadow p-6 rounded mb-6">
      <h3 className="text-lg font-semibold mb-4">🧑 Hồ sơ người dùng</h3>

      <div className="flex items-center gap-4 mb-4">
        <img
          src={userData.avatar_url || 'https://placehold.co/80x80'}
          alt="avatar"
          className="w-20 h-20 rounded-full object-cover"
        />
        <input type="file" accept="image/*" onChange={handleAvatarUpload} />
      </div>

      <label className="block mb-1 font-medium">Họ tên</label>
      <input
        value={userData.name}
        onChange={e => setUserData({ ...userData, name: e.target.value })}
        className="w-full p-2 border rounded mb-4"
        placeholder="VD: 17-Hà"
      />

      <label className="block mb-1 font-medium">Số điện thoại</label>
      <input
        value={userData.phone}
        onChange={e => setUserData({ ...userData, phone: e.target.value })}
        className="w-full p-2 border rounded mb-4"
        placeholder="VD: 0909xxxxxx"
      />

      <label className="block mb-1 font-medium">Địa chỉ</label>
      <textarea
        value={userData.address}
        onChange={e => setUserData({ ...userData, address: e.target.value })}
        className="w-full p-2 border rounded mb-4"
        placeholder="VD: 123 Nguyễn Văn Cừ, Quận 1, TP.HCM"
      />

      <button
        onClick={save}
        className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
      >
        💾 Lưu thông tin
      </button>
    </div>
  )
}
