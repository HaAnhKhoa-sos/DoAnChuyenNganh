import React from 'react'
import { Link } from 'react-router-dom'

export default function ProductCard({ product }) {
  const img = product.image_url || 'https://placehold.co/300x300?text=No+Image'
  const price = Number(product.price || 0).toLocaleString('vi-VN')

  return (
    <div className="bg-white shadow-md rounded-lg overflow-hidden hover:shadow-lg transition duration-300">
      <Link to={`/product/${product.id}`}>
        <img
          src={img}
          alt={product.name}
          className="w-full h-56 object-cover"
          loading="lazy"
        />
      </Link>

      <div className="p-4">
        <h3 className="text-lg font-semibold text-gray-800 mb-1 truncate">
          {product.name}
        </h3>
        <p className="text-pink-600 font-bold text-md mb-2">
          {price}₫
        </p>
        <Link
          to={`/product/${product.id}`}
          className="inline-block mt-2 px-4 py-2 bg-blue-500 text-white text-sm rounded hover:bg-blue-600"
        >
          👀 Xem chi tiết
        </Link>
      </div>
    </div>
  )
}
