import React, { useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import { FiPlus, FiTrash2, FiSave, FiMinus, FiPlusCircle, FiArrowLeft } from "react-icons/fi";
import { toast } from "react-toastify";

export default function ProductSizes() {
  const { id } = useParams(); // product_id
  const productId = Number(id);

  const [product, setProduct] = useState(null);
  const [sizes, setSizes] = useState([]);
  const [loading, setLoading] = useState(true);

  const [newSize, setNewSize] = useState("");
  const [newQty, setNewQty] = useState(0);

  useEffect(() => {
    fetchAll();
  }, [productId]);

  async function fetchAll() {
    setLoading(true);
    const [{ data: p }, { data: ps, error: e2 }] = await Promise.all([
      supabase
        .from("products")
        .select("id, name, stock, brand, price, image_url")
        .eq("id", productId)
        .single(),
      supabase
        .from("product_sizes")
        .select("id, size, quantity")
        .eq("product_id", productId)
        .order("size", { ascending: true }),
    ]);
    if (e2) {
      console.error(e2);
      toast.error("Không tải được size");
    }
    setProduct(p || null);
    setSizes(ps || []);
    setLoading(false);
  }

  const totalFromSizes = useMemo(
    () => sizes.reduce((s, r) => s + (Number(r.quantity) || 0), 0),
    [sizes]
  );

  async function addSize(e) {
    e.preventDefault();
    const size = newSize.trim();
    const qty = Number(newQty || 0);
    if (!size) {
      toast.info("Nhập tên size (ví dụ: 40, 41, M, L...)");
      return;
    }
    const { data, error } = await supabase
      .from("product_sizes")
      .insert({ product_id: productId, size, quantity: qty })
      .select()
      .single();
    if (error) {
      console.error(error);
      toast.error("Thêm size thất bại");
      return;
    }
    setSizes((s) => [...s, data].sort((a, b) => String(a.size).localeCompare(String(b.size))));
    setNewSize("");
    setNewQty(0);
    toast.success("Đã thêm size");
  }

  async function updateQty(rowId, qty) {
    const q = Math.max(0, Number(qty || 0));
    setSizes((s) => s.map((r) => (r.id === rowId ? { ...r, quantity: q } : r)));
    const { error } = await supabase.from("product_sizes").update({ quantity: q }).eq("id", rowId);
    if (error) {
      console.error(error);
      toast.error("Cập nhật số lượng thất bại");
      fetchAll();
    } else {
      toast.success("Đã lưu số lượng");
    }
  }

  async function inc(row, delta) {
    const next = Math.max(0, Number(row.quantity || 0) + delta);
    await updateQty(row.id, next);
  }

  async function deleteSize(row) {
    const ok = confirm(`Xoá size "${row.size}" ?`);
    if (!ok) return;
    const old = sizes;
    setSizes((s) => s.filter((r) => r.id !== row.id));
    const { error } = await supabase.from("product_sizes").delete().eq("id", row.id);
    if (error) {
      console.error(error);
      toast.error("Xoá size thất bại");
      setSizes(old);
    } else {
      toast.success("Đã xoá size");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            to="/admin/products"
            className="text-sm text-slate-600 hover:underline inline-flex items-center gap-1"
          >
            <FiArrowLeft /> Quay lại danh sách
          </Link>
          <h1 className="text-2xl font-bold">Quản lý size</h1>
        </div>
      </div>

      <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        {product?.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            className="h-16 w-16 rounded object-cover ring-1 ring-slate-200"
          />
        ) : (
          <div className="h-16 w-16 rounded bg-slate-100" />
        )}
        <div className="flex-1">
          <div className="text-base font-semibold">{product?.name}</div>
          <div className="text-sm text-slate-600">
            Giá: <b>{Number(product?.price || 0).toLocaleString("vi-VN")}₫</b> • Brand:{" "}
            <b>{product?.brand || "—"}</b>
          </div>
          <div className="text-sm text-slate-600">
            Tổng tồn (theo size): <b>{totalFromSizes}</b>
            {product?.stock !== undefined ? (
              <>
                {" "}
                • products.stock: <b>{product.stock}</b>
              </>
            ) : null}
          </div>
        </div>
        <button
          onClick={fetchAll}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm hover:bg-slate-50"
        >
          Làm mới
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <Th>Size</Th>
                <Th>Số lượng</Th>
                <Th className="text-right pr-4">Thao tác</Th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="border-t">
                    <Td>
                      <div className="h-4 w-20 animate-pulse rounded bg-slate-200" />
                    </Td>
                    <Td>
                      <div className="h-4 w-24 animate-pulse rounded bg-slate-200" />
                    </Td>
                    <Td className="text-right pr-4">
                      <div className="ml-auto h-8 w-28 animate-pulse rounded bg-slate-200" />
                    </Td>
                  </tr>
                ))
              ) : sizes.length ? (
                sizes.map((r) => (
                  <tr key={r.id} className="border-t hover:bg-slate-50/60">
                    <Td className="font-medium">{r.size}</Td>
                    <Td>
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => inc(r, -1)}
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs hover:bg-slate-50"
                          title="Giảm 1"
                        >
                          <FiMinus />
                        </button>
                        <input
                          type="number"
                          min={0}
                          value={r.quantity}
                          onChange={(e) => {
                            const v = Math.max(0, Number(e.target.value || 0));
                            setSizes((s) =>
                              s.map((x) => (x.id === r.id ? { ...x, quantity: v } : x))
                            );
                          }}
                          onBlur={(e) => updateQty(r.id, e.target.value)}
                          className="w-24 rounded-lg border border-slate-200 bg-white px-3 py-1 text-sm shadow-sm outline-none focus:ring-2 focus:ring-slate-300"
                        />
                        <button
                          onClick={() => inc(r, +1)}
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs hover:bg-slate-50"
                          title="Tăng 1"
                        >
                          <FiPlus />
                        </button>
                        <button
                          onClick={() => updateQty(r.id, r.quantity)}
                          className="ml-2 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                          title="Lưu"
                        >
                          <FiSave /> Lưu
                        </button>
                      </div>
                    </Td>
                    <Td className="text-right pr-4">
                      <button
                        onClick={() => deleteSize(r)}
                        className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                      >
                        <FiTrash2 /> Xoá
                      </button>
                    </Td>
                  </tr>
                ))
              ) : (
                <tr>
                  <Td colSpan={3} className="py-10 text-center text-slate-500">
                    Chưa có size cho sản phẩm này
                  </Td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t bg-slate-50 p-4">
          <form onSubmit={addSize} className="flex flex-wrap items-end gap-3">
            <div>
              <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Size mới
              </div>
              <input
                className="w-40 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm outline-none focus:ring-2 focus:ring-slate-300"
                placeholder="VD: 40, 41, M, L"
                value={newSize}
                onChange={(e) => setNewSize(e.target.value)}
                required
              />
            </div>
            <div>
              <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Số lượng
              </div>
              <input
                type="number"
                min={0}
                className="w-32 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm outline-none focus:ring-2 focus:ring-slate-300"
                value={newQty}
                onChange={(e) => setNewQty(e.target.value)}
                required
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              <FiPlusCircle /> Thêm size
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

function Th({ children, className = "" }) {
  return (
    <th
      className={`p-3 text-left text-xs font-semibold uppercase tracking-wide ${className}`}
    >
      {children}
    </th>
  );
}

function Td({ children, className = "", ...rest }) {
  return (
    <td className={`p-3 align-middle ${className}`} {...rest}>
      {children}
    </td>
  );
}
