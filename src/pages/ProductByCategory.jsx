import React, { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import ProductCard from '../components/ProductCard'

export default function ProductByCategory() {
  const { id } = useParams()
  const [products, setProducts] = useState([])
  const [categoryName, setCategoryName] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchProducts = async () => {
      // Lấy tên danh mục
      const { data: category, error: catError } = await supabase
        .from('categories')
        .select('name')
        .eq('id', id)
        .single()

      if (catError) {
        console.error('Lỗi khi lấy danh mục:', catError.message)
        return
      }

      setCategoryName(category.name)

      // Lấy sản phẩm theo danh mục
      const { data: productData, error: prodError } = await supabase
        .from('products')
        .select('id, name, description, price, image_url')
        .eq('category_id', id)

      if (prodError) {
        console.error('Lỗi khi lấy sản phẩm:', prodError.message)
        return
      }

      setProducts(productData || [])
      setLoading(false)
    }

    fetchProducts()
  }, [id])

  if (loading) return <p>Đang tải sản phẩm...</p>

  return (
    <div className="max-w-3xl mx-auto mt-8">
      <h2 className="text-2xl font-bold mb-6">🗂️ {categoryName}</h2>
      {products.length === 0 ? (
        <p className="text-gray-500">Không có sản phẩm nào trong danh mục này.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {products.map(product => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  )
}
