import React, { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";

const STATUS_LABELS = {
  pending: "⏳ Chờ xác nhận",
  confirmed: "✅ Đã xác nhận",
  delivered: "📦 Đã giao",
  cancelled: "❌ Đã hủy",
};

const STATUS_LIST = ["pending", "confirmed", "delivered", "cancelled"];

export default function OrderList() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  useEffect(() => {
    fetchOrders();
  }, []);

  async function fetchOrders() {
    setLoading(true);
    setErr("");
    const { data, error } = await supabase
      .from("orders")
      .select("id, total_amount, status, created_at, shipping_address, payment_method")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("❌ Lỗi khi lấy đơn hàng:", error);
      setErr("Không thể tải danh sách đơn hàng.");
    } else {
      setOrders(data || []);
    }
    setLoading(false);
  }

  async function updateStatus(orderId, newStatus) {
    if (!window.confirm(`Bạn chắc chắn muốn chuyển trạng thái đơn #${orderId} sang "${STATUS_LABELS[newStatus]}"?`)) {
      return;
    }

    // Optimistic update
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, status: newStatus } : o
      )
    );

    const { error } = await supabase
      .from("orders")
      .update({ status: newStatus })
      .eq("id", orderId);

    if (error) {
      console.error("❌ Lỗi cập nhật trạng thái:", error);
      alert("Cập nhật trạng thái thất bại, vui lòng thử lại.");

      // rollback
      await fetchOrders();
    }
  }

  // 💰 Doanh thu chỉ tính các đơn đã xác nhận
  const totalRevenue = orders
    .filter((o) => o.status === "confirmed")
    .reduce((sum, o) => sum + Number(o.total_amount || 0), 0);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">📦 Danh sách đơn hàng</h1>

      {err && (
        <div className="mb-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {err}
        </div>
      )}

      <p className="mb-4 text-sm">
        💰 Doanh thu (chỉ tính đơn <strong>đã xác nhận</strong>):{" "}
        <span className="font-bold text-pink-600">
          {totalRevenue.toLocaleString()}₫
        </span>
      </p>

      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="bg-gray-50 text-left text-xs font-semibold uppercase text-gray-500">
              <th className="px-3 py-2">ID</th>
              <th className="px-3 py-2">Ngày</th>
              <th className="px-3 py-2">Địa chỉ</th>
              <th className="px-3 py-2">Thanh toán</th>
              <th className="px-3 py-2">Tiền</th>
              <th className="px-3 py-2">Trạng thái</th>
              <th className="px-3 py-2">Hành động</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} className="px-3 py-4 text-center text-gray-500">
                  ⏳ Đang tải đơn hàng...
                </td>
              </tr>
            ) : orders.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-3 py-4 text-center text-gray-500">
                  📭 Chưa có đơn hàng nào.
                </td>
              </tr>
            ) : (
              orders.map((o) => (
                <tr
                  key={o.id}
                  className="border-t text-sm hover:bg-gray-50"
                >
                  <td className="px-3 py-2 font-mono text-xs text-gray-700">
                    #{o.id}
                  </td>
                  <td className="px-3 py-2">
                    {new Date(o.created_at).toLocaleDateString("vi-VN")}
                  </td>
                  <td className="px-3 py-2 max-w-xs truncate">
                    {o.shipping_address}
                  </td>
                  <td className="px-3 py-2">
                    <span className="rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                      {o.payment_method || "N/A"}
                    </span>
                  </td>
                  <td className="px-3 py-2 font-semibold text-pink-600">
                    {Number(o.total_amount || 0).toLocaleString()}₫
                  </td>
                  <td className="px-3 py-2">
                    <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700">
                      {STATUS_LABELS[o.status] || o.status}
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex flex-wrap gap-1">
                      {STATUS_LIST.map((st) => (
                        <button
                          key={st}
                          onClick={() => updateStatus(o.id, st)}
                          disabled={o.status === st}
                          className={`rounded-full px-2.5 py-1 text-xs border transition 
                            ${
                              o.status === st
                                ? "bg-gray-800 text-white border-gray-800 cursor-default"
                                : "bg-white text-gray-700 border-gray-300 hover:bg-gray-100"
                            }`}
                        >
                          {STATUS_LABELS[st]}
                        </button>
                      ))}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
