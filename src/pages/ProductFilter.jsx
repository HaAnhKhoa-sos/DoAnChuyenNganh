import React, { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import ProductCard from '../components/ProductCard'

export default function ProductFilter() {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [brands, setBrands] = useState([])
  const [sizes, setSizes] = useState([])

  const [selectedCategory, setSelectedCategory] = useState(null)
  const [selectedBrand, setSelectedBrand] = useState(null)
  const [selectedSize, setSelectedSize] = useState(null)
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')

  useEffect(() => {
    const fetchFilters = async () => {
      const { data: catData } = await supabase.from('categories').select('*')
      setCategories(catData || [])

      const { data: brandData } = await supabase
        .from('products')
        .select('brand')
      const uniqueBrands = [...new Set(brandData.map(p => p.brand))]
      setBrands(uniqueBrands)

      const { data: sizeData } = await supabase
        .from('product_sizes')
        .select('size')
      const uniqueSizes = [...new Set(sizeData.map(s => s.size))]
      setSizes(uniqueSizes)
    }

    fetchFilters()
  }, [])

  useEffect(() => {
    const fetchProducts = async () => {
      let query = supabase.from('products').select('*')

      if (selectedCategory) query = query.eq('category_id', selectedCategory)
      if (selectedBrand) query = query.eq('brand', selectedBrand)
      if (minPrice) query = query.gte('price', minPrice)
      if (maxPrice) query = query.lte('price', maxPrice)

      if (selectedSize) {
        const { data: sizeMatches } = await supabase
          .from('product_sizes')
          .select('product_id')
          .eq('size', selectedSize)
        const productIds = sizeMatches.map(s => s.product_id)
        query = query.in('id', productIds)
      }

      const { data } = await query
      setProducts(data || [])
    }

    fetchProducts()
  }, [selectedCategory, selectedBrand, selectedSize, minPrice, maxPrice])

  return (
    <div className="flex max-w-7xl mx-auto p-6">
      {/* Sidebar bộ lọc */}
      <aside className="w-64 pr-6 hidden md:block">
        <h2 className="text-lg font-bold mb-4">Bộ lọc sản phẩm</h2>

        {/* Danh mục */}
        <div className="mb-6">
          <h3 className="font-semibold mb-2">Danh mục</h3>
          <ul className="space-y-1 text-sm text-gray-700">
            {categories.map(cat => (
              <li
                key={cat.id}
                className={`cursor-pointer hover:text-blue-600 ${
                  selectedCategory === cat.id ? 'font-bold text-blue-700' : ''
                }`}
                onClick={() => setSelectedCategory(cat.id)}
              >
                {cat.name}
              </li>
            ))}
            <li
              className={`cursor-pointer hover:text-blue-600 ${
                selectedCategory === null ? 'font-bold text-blue-700' : ''
              }`}
              onClick={() => setSelectedCategory(null)}
            >
              Tất cả sản phẩm
            </li>
          </ul>
        </div>

        {/* Giá */}
        <div className="mb-6">
          <h3 className="font-semibold mb-2">Khoảng giá</h3>
          <div className="flex gap-2 text-sm">
            <input
              type="number"
              placeholder="Từ"
              className="w-20 border rounded px-2 py-1"
              value={minPrice}
              onChange={e => setMinPrice(e.target.value)}
            />
            <input
              type="number"
              placeholder="Đến"
              className="w-20 border rounded px-2 py-1"
              value={maxPrice}
              onChange={e => setMaxPrice(e.target.value)}
            />
          </div>
        </div>

        {/* Thương hiệu */}
        <div className="mb-6">
          <h3 className="font-semibold mb-2">Thương hiệu</h3>
          <ul className="space-y-1 text-sm text-gray-700">
            {brands.map(brand => (
              <li
                key={brand}
                className={`cursor-pointer hover:text-blue-600 ${
                  selectedBrand === brand ? 'font-bold text-blue-700' : ''
                }`}
                onClick={() => setSelectedBrand(brand)}
              >
                {brand}
              </li>
            ))}
            <li
              className={`cursor-pointer hover:text-blue-600 ${
                selectedBrand === null ? 'font-bold text-blue-700' : ''
              }`}
              onClick={() => setSelectedBrand(null)}
            >
              Tất cả thương hiệu
            </li>
          </ul>
        </div>

        {/* Size */}
        <div className="mb-6">
          <h3 className="font-semibold mb-2">Size</h3>
          <div className="flex gap-2 flex-wrap">
            {sizes.map(size => (
              <button
                key={size}
                className={`px-3 py-1 border rounded text-sm ${
                  selectedSize === size ? 'bg-blue-600 text-white' : ''
                }`}
                onClick={() => setSelectedSize(size)}
              >
                {size}
              </button>
            ))}
            <button
              className={`px-3 py-1 border rounded text-sm ${
                selectedSize === null ? 'bg-blue-600 text-white' : ''
              }`}
              onClick={() => setSelectedSize(null)}
            >
              Tất cả
            </button>
          </div>
        </div>
      </aside>

      {/* Grid sản phẩm */}
      <main className="flex-1">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold">🛍️ Sản phẩm giày</h1>
          <p className="text-gray-600">Lọc và khám phá sản phẩm phù hợp với bạn</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          {products.map(product => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </main>
    </div>
  )
}
