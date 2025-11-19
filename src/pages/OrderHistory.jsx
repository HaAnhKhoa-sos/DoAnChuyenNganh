import React, { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";

export default function OrderHistory({ session }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  // trạng thái cho form đánh giá
  const [reviewingItem, setReviewingItem] = useState(null); // {itemId, productId, productName}
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewMessage, setReviewMessage] = useState("");

  useEffect(() => {
    const fetchOrders = async () => {
      if (!session) return;

      const { data: ordersData, error: ordersError } = await supabase
        .from("orders")
        .select(`
          id,
          total_amount,
          status,
          created_at,
          shipping_address,
          order_items:order_items(
            id,
            quantity,
            size,
            price,
            product:products(id, name, image_url)
          )
        `)
        .eq("user_id", session.user.id)
        .order("created_at", { ascending: false });

      if (ordersError) {
        console.error("❌ Lỗi khi lấy đơn hàng:", ordersError);
      } else {
        setOrders(ordersData || []);
      }

      setLoading(false);
    };

    fetchOrders();
  }, [session]);

  if (!session) {
    return (
      <p className="text-center mt-10">
        🔒 Vui lòng đăng nhập để xem đơn hàng
      </p>
    );
  }

  if (loading) {
    return <p className="text-center mt-10">⏳ Đang tải đơn hàng...</p>;
  }

  if (orders.length === 0) {
    return (
      <p className="text-center mt-10">📭 Bạn chưa có đơn hàng nào</p>
    );
  }

  const statusLabel = {
    pending: "⏳ Chờ xác nhận",
    confirmed: "✅ Đã xác nhận",
    delivered: "📦 Đã giao",
    cancelled: "❌ Đã hủy",
  };

  const statusColor = {
    pending: "bg-yellow-100 text-yellow-700",
    confirmed: "bg-blue-100 text-blue-700",
    delivered: "bg-green-100 text-green-700",
    cancelled: "bg-red-100 text-red-700",
  };

  async function handleSubmitReview(e) {
    e.preventDefault();
    if (!reviewingItem || !session?.user?.id) return;

    setSubmittingReview(true);
    setReviewMessage("");

    const { error } = await supabase.from("reviews").insert({
      product_id: reviewingItem.productId,
      rating: Number(rating),
      comment,
      user_id: session.user.id, // auth.users id
    });

    if (error) {
      console.error("❌ Lỗi khi lưu đánh giá:", error);
      setReviewMessage("Lưu đánh giá thất bại, vui lòng thử lại.");
    } else {
      setReviewMessage("✅ Cảm ơn bạn đã đánh giá sản phẩm!");
      // reset form
      setReviewingItem(null);
      setRating(5);
      setComment("");
    }

    setSubmittingReview(false);
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">📦 Lịch sử đơn hàng</h1>

      <div className="space-y-6">
        {orders.map((order) => (
          <div
            key={order.id}
            className="border rounded-lg p-4 shadow-sm bg-white"
          >
            <div className="flex justify-between items-center mb-3">
              <div>
                <p className="font-semibold">Mã đơn: #{order.id}</p>
                <p className="text-sm text-gray-600">
                  Ngày đặt:{" "}
                  {new Date(order.created_at).toLocaleDateString("vi-VN")}
                </p>
              </div>
              <span
                className={`px-2 py-1 rounded-full text-sm font-medium ${
                  statusColor[order.status] || "bg-gray-100 text-gray-700"
                }`}
              >
                {statusLabel[order.status] || order.status}
              </span>
            </div>

            <p className="text-sm text-gray-600 mb-3">
              Giao đến: {order.shipping_address}
            </p>

            <div className="space-y-3">
              {order.order_items.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col md:flex-row md:items-center gap-4 border-b pb-3"
                >
                  <div className="flex items-center gap-4 flex-1">
                    <img
                      src={item.product?.image_url}
                      alt={item.product?.name}
                      className="w-20 h-20 object-cover rounded"
                    />
                    <div className="flex-1">
                      <p className="font-semibold">
                        {item.product?.name}
                      </p>
                      <p className="text-sm text-gray-600">
                        Size: {item.size}
                      </p>
                      <p className="text-sm text-gray-600">
                        Số lượng: {item.quantity}
                      </p>
                    </div>
                  </div>

                  <div className="text-right md:w-40">
                    <p className="text-pink-600 font-bold">
                      {(
                        Number(item.price) * Number(item.quantity)
                      ).toLocaleString()}
                      ₫
                    </p>

                    {/* ⭐ Chỉ cho phép đánh giá khi đơn đã giao */}
                    {order.status === "delivered" && item.product && (
                      <div className="mt-2">
                        {reviewingItem?.itemId === item.id ? (
                          <form
                            onSubmit={handleSubmitReview}
                            className="space-y-2 text-left"
                          >
                            <div className="flex items-center gap-1 text-xs">
                              <span>Chọn số sao:</span>
                              {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                  key={star}
                                  type="button"
                                  onClick={() => setRating(star)}
                                  className={
                                    star <= rating
                                      ? "text-yellow-400"
                                      : "text-gray-300"
                                  }
                                >
                                  ★
                                </button>
                              ))}
                            </div>
                            <textarea
                              className="w-full border rounded px-2 py-1 text-xs"
                              rows={2}
                              placeholder="Cảm nhận của bạn về sản phẩm..."
                              value={comment}
                              onChange={(e) =>
                                setComment(e.target.value)
                              }
                            />
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setReviewingItem(null);
                                  setComment("");
                                  setRating(5);
                                }}
                                className="text-xs px-3 py-1 rounded border border-gray-300 text-gray-600 hover:bg-gray-50"
                              >
                                Hủy
                              </button>
                              <button
                                type="submit"
                                disabled={submittingReview}
                                className="text-xs px-3 py-1 rounded bg-pink-600 text-white hover:bg-pink-700 disabled:opacity-60"
                              >
                                {submittingReview
                                  ? "Đang gửi..."
                                  : "Gửi đánh giá"}
                              </button>
                            </div>
                          </form>
                        ) : (
                          <button
                            onClick={() =>
                              setReviewingItem({
                                itemId: item.id,
                                productId: item.product.id,
                                productName: item.product.name,
                              })
                            }
                            className="mt-1 inline-block text-xs text-pink-600 hover:underline"
                          >
                            ⭐ Đánh giá sản phẩm
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 text-right font-bold text-lg text-pink-600">
              Tổng tiền: {Number(order.total_amount).toLocaleString()}₫
            </div>
          </div>
        ))}
      </div>

      {reviewMessage && (
        <p className="mt-4 text-center text-sm text-green-600">
          {reviewMessage}
        </p>
      )}
    </div>
  );
}
