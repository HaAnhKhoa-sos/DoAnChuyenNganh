// src/components/RelatedProducts.jsx
import React, { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import ProductCard from './ProductCard'

export default function RelatedProducts({ categoryId, currentProductId }) {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchRelated = async () => {
      if (!categoryId) {
        setProducts([])
        setLoading(false)
        return
      }

      let query = supabase
        .from('products')
        .select('id, name, price, image_url, category_id')
        .eq('category_id', categoryId)
        .order('created_at', { ascending: false })
        .limit(8)

      // Nếu có truyền currentProductId thì bỏ sản phẩm đang xem ra khỏi list
      if (currentProductId) {
        query = query.neq('id', currentProductId)
      }

      const { data, error } = await query

      if (error) {
        console.error('❌ Lỗi khi lấy sản phẩm liên quan:', error)
        setProducts([])
      } else {
        setProducts(data || [])
      }

      setLoading(false)
    }

    fetchRelated()
  }, [categoryId, currentProductId])

  if (loading) {
    return (
      <div className="mt-10">
        <h2 className="text-xl font-bold mb-4">Sản phẩm liên quan</h2>
        <p className="text-gray-500">⏳ Đang tải sản phẩm...</p>
      </div>
    )
  }

  if (!products.length) {
    return null // không có thì ẩn luôn cho gọn
  }

  return (
    <div className="mt-10">
      <h2 className="text-xl font-bold mb-4">Sản phẩm liên quan</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        {products.map(p => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </div>
  )
}
