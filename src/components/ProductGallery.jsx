export default function ProductGallery({ images }) {
  return (
    <div className="space-y-4">
      {images.map((url, i) => (
        <img key={i} src={url} alt={`Ảnh ${i + 1}`} className="rounded w-full object-cover" />
      ))}
    </div>
  )
}
