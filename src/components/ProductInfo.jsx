export default function ProductInfo({ product }) {
  return (
    <div>
      <h1 className="text-2xl font-bold mb-2">{product.name}</h1>
      <p className="text-pink-600 font-semibold text-lg mb-2">
        {product.price.toLocaleString()}₫
      </p>
      <p className="text-gray-700 mb-4">{product.description}</p>
    </div>
  )
}
