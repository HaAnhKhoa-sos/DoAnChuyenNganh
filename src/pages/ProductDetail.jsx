import React, { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import ProductGallery from '../components/ProductGallery'
import ProductInfo from '../components/ProductInfo'
import SizeSelector from '../components/SizeSelector'
import AddToCartButton from '../components/AddToCartButton'
import ReviewSection from '../components/ReviewSection'
import RelatedProducts from '../components/RelatedProducts'

export default function ProductDetail({ session }) {
  const { id } = useParams()
  const [product, setProduct] = useState(null)
  const [selectedSize, setSelectedSize] = useState(null)

  useEffect(() => {
    const fetchProduct = async () => {
      const { data, error } = await supabase
        .from('products')
        .select('*, product_sizes(size)')
        .eq('id', id)
        .single()

      if (error) {
        console.error('Lỗi khi lấy sản phẩm:', error)
        return
      }

      if (data) {
        setProduct({
          ...data,
          sizes: data.product_sizes?.map(s => s.size) || [],
          images: data.image_url
            ? [data.image_url]
            : ['https://placehold.co/500x500?text=No+Image']
        })
      }
    }

    fetchProduct()
  }, [id])

  if (!product) return <p className="text-center mt-10">⏳ Đang tải sản phẩm...</p>

  return (
    <div className="max-w-5xl mx-auto p-6 bg-white rounded shadow">
      <div className="grid md:grid-cols-2 gap-8">
        <ProductGallery images={product.images} />
        <div>
          <ProductInfo product={product} />
          <SizeSelector
            sizes={product.sizes}
            selectedSize={selectedSize}
            setSelectedSize={setSelectedSize}
          />
          <AddToCartButton
            product={product}
            selectedSize={selectedSize}
            session={session}
          />
        </div>
      </div>
      <ReviewSection productId={product.id} session={session}/>
      <RelatedProducts categoryId={product.category_id} />
    </div>
  )
}
