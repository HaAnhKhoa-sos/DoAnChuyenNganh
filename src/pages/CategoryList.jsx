import React, { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { Link } from 'react-router-dom'

export default function CategoryList() {
  const [categories, setCategories] = useState([])

  useEffect(() => {
    const fetchCategories = async () => {
      const { data, error } = await supabase.from('categories').select('*')
      if (error) {
        console.error('Lỗi khi lấy danh mục:', error.message)
        return
      }
      setCategories(data || [])
    }

    fetchCategories()
  }, [])

  return (
    <div className="max-w-xl mx-auto mt-8">
      <h2 className="text-xl font-bold mb-4">📂 Danh mục sản phẩm</h2>
      <div className="grid grid-cols-2 gap-4">
        {categories.map(cat => (
          <Link
            key={cat.id}
            to={`/category/${cat.id}`}
            className="bg-white shadow rounded p-4 hover:bg-gray-100 transition"
          >
            <h3 className="text-lg font-semibold">{cat.name}</h3>
            <p className="text-sm text-gray-600">{cat.description}</p>
          </Link>
        ))}
      </div>
    </div>
  )
}
