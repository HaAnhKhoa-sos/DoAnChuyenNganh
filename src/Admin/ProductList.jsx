import React, { useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import {
  FiPlus, FiEdit2, FiTrash2, FiSearch, FiCheck, FiX, FiUpload, FiImage
} from "react-icons/fi";
import { toast } from "react-toastify";
import { Link } from "react-router-dom";
const BUCKET = "product-images"; // nhớ tạo bucket này & set public

export default function ProductList() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState("");
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(null); // {id, ...}

  // Form state (dùng chung cho Add/Edit)
  const [form, setForm] = useState({
    name: "", price: "", category_id: "", brand: "", description: "", image_url: ""
  });
  const [file, setFile] = useState(null);           // file ảnh để upload
  const [preview, setPreview] = useState(null);     // xem trước ảnh

  useEffect(() => { fetchProducts(); }, []);

  async function fetchProducts() {
    setLoading(true);
    const { data, error } = await supabase
      .from("products")
      .select("id, name, price, category_id, brand, description, image_url, created_at, stock")
      .order("created_at", { ascending: false });
    if (error) {
      console.error(error);
      toast.error("Không thể tải danh sách sản phẩm");
    } else {
      setRows(data || []);
    }
    setLoading(false);
  }

  const filtered = useMemo(() => {
    const kw = q.trim().toLowerCase();
    return rows.filter(p =>
      !kw ||
      p.name?.toLowerCase().includes(kw) ||
      String(p.id).includes(kw) ||
      p.brand?.toLowerCase().includes(kw)
    );
  }, [rows, q]);

  /* ----------------- helpers ----------------- */

  function openAdd() {
    setForm({ name: "", price: "", category_id: "", brand: "", description: "", image_url: "" });
    setFile(null);
    setPreview(null);
    setAdding(true);
  }

  function openEdit(p) {
    setForm({
      name: p.name ?? "",
      price: p.price ?? "",
      category_id: p.category_id ?? "",
      brand: p.brand ?? "",
      description: p.description ?? "",
      image_url: p.image_url ?? "",
    });
    setFile(null);
    setPreview(p.image_url || null);
    setEditing(p);
  }

  function onFileChange(e) {
    const f = e.target.files?.[0];
    setFile(f || null);
    if (f) setPreview(URL.createObjectURL(f));
  }

  async function uploadImageIfAny(productIdHint = "new") {
    if (!file) return form.image_url || ""; // không có file => dùng URL sẵn nếu có
    try {
      // tạo tên file duy nhất
      const ext = file.name.split(".").pop();
      const path = `${productIdHint}_${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from(BUCKET).upload(path, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type || "image/*",
      });
      if (upErr) throw upErr;

      // Lấy public URL
      const { data: pub } = supabase.storage.from(BUCKET).getPublicUrl(path);
      const url = pub?.publicUrl;
      if (!url) throw new Error("Không lấy được public URL");
      return url;
    } catch (e) {
      console.error(e);
      toast.error("Upload ảnh thất bại");
      return form.image_url || ""; // fallback về URL sẵn có nếu có
    }
  }

  /* ----------------- CRUD ----------------- */

  async function onCreate(e) {
    e?.preventDefault?.();
    if (!form.name || !form.price) {
      toast.info("Nhập ít nhất Tên và Giá");
      return;
    }
    const imageUrl = await uploadImageIfAny("product");
    const payload = {
      name: form.name,
      price: Number(form.price || 0),
      category_id: form.category_id ? Number(form.category_id) : null,
      brand: form.brand || null,
      description: form.description || null,
      image_url: imageUrl || null,
      created_at: new Date().toISOString(),
    };

    const { data, error } = await supabase.from("products").insert(payload).select().single();
    if (error) {
      console.error(error);
      toast.error("Thêm sản phẩm thất bại");
      return;
    }
    setRows((s) => [data, ...s]);
    toast.success("Đã thêm sản phẩm");
    setAdding(false);
  }

  async function onUpdate(e) {
    e?.preventDefault?.();
    if (!editing?.id) return;
    const imageUrl = await uploadImageIfAny(editing.id);
    const payload = {
      name: form.name,
      price: Number(form.price || 0),
      category_id: form.category_id ? Number(form.category_id) : null,
      brand: form.brand || null,
      description: form.description || null,
      image_url: imageUrl || form.image_url || null,
    };

    const { data, error } = await supabase
      .from("products")
      .update(payload)
      .eq("id", editing.id)
      .select()
      .single();

    if (error) {
      console.error(error);
      toast.error("Cập nhật sản phẩm thất bại");
      return;
    }
    setRows((s) => s.map((x) => (x.id === editing.id ? data : x)));
    toast.success("Đã cập nhật sản phẩm");
    setEditing(null);
  }

  async function onDelete(p) {
    const ok = confirm(`Xoá sản phẩm #${p.id} - ${p.name}?`);
    if (!ok) return;
    const { error } = await supabase.from("products").delete().eq("id", p.id);
    if (error) {
      console.error(error);
      toast.error("Xoá sản phẩm thất bại");
      return;
    }
    setRows((s) => s.filter((x) => x.id !== p.id));
    toast.success("Đã xoá sản phẩm");
  }

  /* ----------------- UI ----------------- */

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold">👟 Sản phẩm</h1>

        <div className="flex flex-wrap items-center gap-2">
          <label className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm shadow-sm">
            <FiSearch className="text-slate-500" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Tìm theo tên, id, hoặc brand…"
              className="w-64 bg-transparent outline-none"
            />
          </label>
          <button
            onClick={openAdd}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 active:scale-[0.98]"
          >
            <FiPlus /> Thêm
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <Th className="w-[72px]">Ảnh</Th>
                <Th>Tên</Th>
                <Th>Giá</Th>
                <Th>Brand</Th>
                <Th>Danh mục</Th>
                <Th>Stock</Th>
                <Th className="text-right pr-4">Thao tác</Th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i} className="border-t">
                    <Td><div className="h-12 w-12 animate-pulse rounded bg-slate-200" /></Td>
                    <Td><div className="h-4 w-40 animate-pulse rounded bg-slate-200" /></Td>
                    <Td><div className="h-4 w-24 animate-pulse rounded bg-slate-200" /></Td>
                    <Td><div className="h-4 w-24 animate-pulse rounded bg-slate-200" /></Td>
                    <Td><div className="h-4 w-24 animate-pulse rounded bg-slate-200" /></Td>
                    <Td><div className="h-4 w-16 animate-pulse rounded bg-slate-200" /></Td>
                    <Td className="text-right pr-4"><div className="ml-auto h-8 w-28 animate-pulse rounded bg-slate-200" /></Td>
                  </tr>
                ))
              ) : filtered.length ? (
                filtered.map((p) => (
                  <tr key={p.id} className="border-t hover:bg-slate-50/60">
                    <Td>
                      {p.image_url ? (
                        <img
                          src={p.image_url}
                          alt={p.name}
                          className="h-12 w-12 rounded object-cover ring-1 ring-slate-200"
                        />
                      ) : (
                        <div className="flex h-12 w-12 items-center justify-center rounded bg-slate-100 text-slate-400">
                          <FiImage />
                        </div>
                      )}
                    </Td>
                    <Td className="font-medium">{p.name}</Td>
                    <Td>{Number(p.price || 0).toLocaleString("vi-VN")}₫</Td>
                    <Td className="text-slate-600">{p.brand || "—"}</Td>
                    <Td className="text-slate-600">{p.category_id ?? "—"}</Td>
                    <Td><span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-100">{p.stock ?? 0}</span></Td>
                    <Td className="text-right pr-4">
                        <Link
                        to={`/admin/products/${p.id}/sizes`}
                        className="mr-2 inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-50"
                        >
                          Quản lý size
                        </Link>
                      <button
                        onClick={() => openEdit(p)}
                        className="mr-2 inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-50"
                      >
                        <FiEdit2 /> Sửa
                      </button>
                      <button
                        onClick={() => onDelete(p)}
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-rose-700"
                      >
                        <FiTrash2 /> Xoá
                      </button>
                    </Td>
                  </tr>
                ))
              ) : (
                <tr>
                  <Td colSpan={7} className="py-10 text-center text-slate-500">
                    Không có sản phẩm phù hợp
                  </Td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Modal */}
      {adding && (
        <Modal title="Thêm sản phẩm" onClose={() => setAdding(false)}>
          <ProductForm
            form={form}
            setForm={setForm}
            file={file}
            onFileChange={onFileChange}
            preview={preview}
            onCancel={() => setAdding(false)}
            onSubmit={onCreate}
          />
        </Modal>
      )}

      {/* Edit Modal */}
      {editing && (
        <Modal title={`Sửa: ${editing.name}`} onClose={() => setEditing(null)}>
          <ProductForm
            form={form}
            setForm={setForm}
            file={file}
            onFileChange={onFileChange}
            preview={preview}
            onCancel={() => setEditing(null)}
            onSubmit={onUpdate}
          />
        </Modal>
      )}
    </div>
  );
}

/* ---------- Form component ---------- */

function ProductForm({ form, setForm, file, onFileChange, preview, onCancel, onSubmit }) {
  return (
    <form onSubmit={onSubmit} className="grid gap-3 md:grid-cols-2">
      <Field label="Tên sản phẩm">
        <input
          className="input"
          value={form.name}
          onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          required
        />
      </Field>
      <Field label="Giá (₫)">
        <input
          type="number"
          className="input"
          value={form.price}
          onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
          required
        />
      </Field>
      <Field label="Brand">
        <input
          className="input"
          value={form.brand}
          onChange={(e) => setForm((f) => ({ ...f, brand: e.target.value }))}
        />
      </Field>
      <Field label="Danh mục (ID)">
        <input
          type="number"
          className="input"
          value={form.category_id}
          onChange={(e) => setForm((f) => ({ ...f, category_id: e.target.value }))}
        />
      </Field>
      <Field label="Mô tả" className="md:col-span-2">
        <textarea
          className="input min-h-[80px]"
          value={form.description}
          onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
        />
      </Field>

      {/* Ảnh: upload file hoặc dán URL */}
      <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-3">
        <Field label="Ảnh (Upload)">
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50">
            <FiUpload />
            <span>Chọn ảnh…</span>
            <input type="file" accept="image/*" className="hidden" onChange={onFileChange} />
          </label>
          {preview && (
            <img src={preview} alt="preview" className="mt-2 h-28 w-28 rounded object-cover ring-1 ring-slate-200" />
          )}
        </Field>

        <Field label="Ảnh (URL)">
          <input
            className="input"
            value={form.image_url}
            onChange={(e) => setForm((f) => ({ ...f, image_url: e.target.value }))}
            placeholder="https://..."
          />
          {!preview && form.image_url ? (
            <img src={form.image_url} alt="preview" className="mt-2 h-28 w-28 rounded object-cover ring-1 ring-slate-200" />
          ) : null}
        </Field>
      </div>
          
      <div className="md:col-span-2 flex justify-end gap-2 pt-2">
        <BtnSecondary onClick={onCancel}><FiX /> Hủy</BtnSecondary>
        <BtnPrimary type="submit"><FiCheck /> Lưu</BtnPrimary>
      </div>
    </form>
  );
}

/* ---------- Small UI ---------- */

function Th({ children, className = "" }) {
  return <th className={`p-3 text-left text-xs font-semibold uppercase tracking-wide ${className}`}>{children}</th>;
}
function Td({ children, className = "", ...rest }) {
  return <td className={`p-3 align-middle ${className}`} {...rest}>{children}</td>;
}
function Field({ label, children, className = "" }) {
  return (
    <label className={`block ${className}`}>
      <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</div>
      {children}
    </label>
  );
}
function Modal({ title, children, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/40" onClick={onClose} />
      <div className="relative w-full max-w-3xl rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-semibold">{title}</h3>
          <button onClick={onClose} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" title="Đóng">
            <FiX />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
function BtnPrimary({ children, ...rest }) {
  return (
    <button
      {...rest}
      className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 active:scale-[0.98]"
    >
      {children}
    </button>
  );
}
function BtnSecondary({ children, ...rest }) {
  return (
    <button
      {...rest}
      className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
    >
      {children}
    </button>
  );
}

/* Tailwind input */
const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm outline-none focus:ring-2 focus:ring-slate-300";
