import React from 'react'

export default function SizeSelector({ sizes, selectedSize, setSelectedSize }) {
  if (!sizes || sizes.length === 0) return null

  return (
    <div className="mt-4">
      <h4 className="font-semibold mb-2">Chọn size:</h4>
      <div className="flex flex-wrap gap-2">
        {sizes.map((size) => (
          <button
            key={size}
            onClick={() => setSelectedSize(size)}
            className={`px-4 py-2 border rounded ${
              selectedSize === size
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-gray-800 border-gray-300 hover:border-blue-400'
            }`}
          >
            {size}
          </button>
        ))}
      </div>
    </div>
  )
}
