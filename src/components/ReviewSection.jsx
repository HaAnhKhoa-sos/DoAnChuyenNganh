import React, { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { FiStar } from 'react-icons/fi'

export default function ReviewSection({ productId, session }) {
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [canReview, setCanReview] = useState(false)
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Lấy danh sách review
  useEffect(() => {
    const fetchReviews = async () => {
      setLoading(true)
      const { data, error } = await supabase
        .from('reviews')
        .select('id, rating, comment, created_at, user_id')
        .eq('product_id', productId)
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Lỗi khi lấy đánh giá:', error)
      } else {
        setReviews(data || [])
      }
      setLoading(false)
    }

    if (productId) {
      fetchReviews()
    }
  }, [productId])

  // Kiểm tra quyền đánh giá: có đơn delivered chứa product này hay không
  useEffect(() => {
    const checkCanReview = async () => {
      if (!session?.user?.id) {
        setCanReview(false)
        return
      }

      const { data, error } = await supabase
        .from('orders')
        .select(
          `
          id,
          status,
          order_items:order_items (
            product_id
          )
        `
        )
        .eq('user_id', session.user.id)
        .eq('status', 'delivered')

      if (error) {
        console.error('Lỗi khi kiểm tra quyền đánh giá:', error)
        setCanReview(false)
        return
      }

      const hasDeliveredOrder = (data || []).some((order) =>
        order.order_items?.some((item) => item.product_id === Number(productId))
      )

      setCanReview(hasDeliveredOrder)
    }

    checkCanReview()
  }, [session, productId])

  const myReview = useMemo(
    () => reviews.find((r) => r.user_id === session?.user?.id),
    [reviews, session]
  )

  const avgRating = useMemo(() => {
    if (!reviews.length) return 0
    return (
      reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) /
      reviews.length
    )
  }, [reviews])

  async function handleSubmit(e) {
    e.preventDefault()
    if (!session?.user?.id) {
      alert('Vui lòng đăng nhập để đánh giá.')
      return
    }
    if (!canReview) {
      alert('Bạn chỉ có thể đánh giá sau khi đơn hàng đã được giao.')
      return
    }
    if (!rating) {
      alert('Vui lòng chọn số sao.')
      return
    }

    setSubmitting(true)

    const { error } = await supabase.from('reviews').insert({
      product_id: productId,
      rating,
      comment,
      user_id: session.user.id,
    })

    if (error) {
      console.error('Lỗi khi gửi đánh giá:', error)
      alert('Gửi đánh giá thất bại, vui lòng thử lại.')
    } else {
      setComment('')
      // reload danh sách review
      const { data } = await supabase
        .from('reviews')
        .select('id, rating, comment, created_at, user_id')
        .eq('product_id', productId)
        .order('created_at', { ascending: false })

      setReviews(data || [])
    }

    setSubmitting(false)
  }

  return (
    <div className="mt-10 border-t pt-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-bold">Đánh giá sản phẩm</h2>
        {reviews.length > 0 && (
          <div className="flex items-center gap-1 text-sm text-yellow-600">
            <FiStar />
            <span className="font-semibold">
              {avgRating.toFixed(1)}/5
            </span>
            <span className="text-gray-500">
              ({reviews.length} đánh giá)
            </span>
          </div>
        )}
      </div>

      {/* Form đánh giá */}
      {session ? (
        myReview ? (
          <div className="mb-5 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700">
            Bạn đã đánh giá sản phẩm này với {myReview.rating}⭐.
            Cảm ơn bạn đã phản hồi!
          </div>
        ) : canReview ? (
          <form onSubmit={handleSubmit} className="mb-6 space-y-3">
            <div>
              <label className="mb-1 block text-sm font-medium">
                Chọn số sao
              </label>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    type="button"
                    key={star}
                    onClick={() => setRating(star)}
                    className={`flex h-8 w-8 items-center justify-center rounded-full border text-sm ${
                      star <= rating
                        ? 'border-yellow-400 bg-yellow-400 text-white'
                        : 'border-gray-300 bg-white text-gray-500'
                    }`}
                  >
                    {star}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Nhận xét của bạn
              </label>
              <textarea
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                placeholder="Chia sẻ cảm nhận của bạn về sản phẩm..."
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="rounded-md bg-pink-600 px-4 py-2 text-sm font-semibold text-white hover:bg-pink-700 disabled:opacity-60"
            >
              {submitting ? 'Đang gửi...' : 'Gửi đánh giá'}
            </button>
          </form>
        ) : (
          <p className="mb-6 text-sm text-gray-500">
            Bạn chỉ có thể đánh giá sản phẩm sau khi đơn hàng chứa sản phẩm này
            đã được giao (trạng thái <strong>đã giao</strong>).
          </p>
        )
      ) : (
        <p className="mb-6 text-sm text-gray-500">
          🔒 Vui lòng đăng nhập để đánh giá sản phẩm.
        </p>
      )}

      {/* Danh sách đánh giá */}
      {loading ? (
        <p className="text-sm text-gray-500">⏳ Đang tải đánh giá...</p>
      ) : reviews.length === 0 ? (
        <p className="text-sm text-gray-500">
          Chưa có đánh giá nào cho sản phẩm này.
        </p>
      ) : (
        <div className="space-y-4">
          {reviews.map((r) => (
            <div
              key={r.id}
              className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-sm"
            >
              <div className="mb-1 flex items-center justify-between">
                <div className="flex items-center gap-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <FiStar
                      key={i}
                      className={
                        i < r.rating
                          ? 'text-yellow-500'
                          : 'text-gray-300'
                      }
                    />
                  ))}
                </div>
                <span className="text-xs text-gray-400">
                  {new Date(r.created_at).toLocaleDateString('vi-VN')}
                </span>
              </div>
              <p className="text-gray-700">
                {r.comment || '(Không có nội dung)'}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
