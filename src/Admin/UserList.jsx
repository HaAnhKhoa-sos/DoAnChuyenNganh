import React, { useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import {
  FiEdit2,
  FiTrash2,
  FiPlus,
  FiSearch,
  FiCheck,
  FiX,
  FiUser,
} from "react-icons/fi";
import { toast } from "react-toastify";

export default function UserList() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [page, setPage] = useState(1);
  const pageSize = 10;

  // Modal states
  const [editing, setEditing] = useState(null); // {id, name, email, role}
  const [deleting, setDeleting] = useState(null); // user obj
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", role: "user" });

  useEffect(() => {
    async function fetchUsers() {
      setLoading(true);
      const { data, error } = await supabase
        .from("users")
        .select("id, name, email, role, created_at")
        .order("created_at", { ascending: false });

      if (error) {
        console.error("❌ Lỗi khi lấy danh sách người dùng:", error);
        toast.error("Không thể tải danh sách người dùng");
      } else {
        setRows(data || []);
      }
      setLoading(false);
    }
    fetchUsers();
  }, []);

  // filter + search
  const filtered = useMemo(() => {
    const kw = q.trim().toLowerCase();
    return rows.filter((u) => {
      const byRole = roleFilter === "all" || u.role === roleFilter;
      const byKW =
        !kw ||
        u.name?.toLowerCase().includes(kw) ||
        u.email?.toLowerCase().includes(kw);
      return byRole && byKW;
    });
  }, [rows, q, roleFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page]);

  function resetForm() {
    setForm({ name: "", email: "", role: "user" });
  }

  /* ---------------- CRUD ---------------- */

  async function onCreate(e) {
    e?.preventDefault?.();
    if (!form.name || !form.email) {
      toast.info("Vui lòng nhập Tên và Email");
      return;
    }
    const payload = {
      name: form.name,
      email: form.email,
      role: form.role || "user",
      created_at: new Date().toISOString(),
    };
    const { data, error } = await supabase.from("users").insert(payload).select().single();
    if (error) {
      console.error(error);
      toast.error("Thêm người dùng thất bại");
      return;
    }
    setRows((s) => [data, ...s]);
    toast.success("Đã thêm người dùng");
    setAdding(false);
    resetForm();
  }

  async function onUpdate(e) {
    e?.preventDefault?.();
    const { id, name, email, role } = editing;
    if (!id) return;
    const { data, error } = await supabase
      .from("users")
      .update({ name, email, role })
      .eq("id", id)
      .select()
      .single();
    if (error) {
      console.error(error);
      toast.error("Cập nhật thất bại");
      return;
    }
    setRows((s) => s.map((x) => (x.id === id ? data : x)));
    toast.success("Đã cập nhật");
    setEditing(null);
  }

  async function onDelete() {
    if (!deleting?.id) return;
    const id = deleting.id;
    const { error } = await supabase.from("users").delete().eq("id", id);
    if (error) {
      console.error(error);
      toast.error("Xoá thất bại");
      return;
    }
    setRows((s) => s.filter((x) => x.id !== id));
    toast.success("Đã xoá người dùng");
    setDeleting(null);
  }

  /* ---------------- UI helpers ---------------- */

  function RoleBadge({ role }) {
    const map = {
      admin: "bg-purple-100 text-purple-700 ring-purple-200",
      user: "bg-emerald-100 text-emerald-700 ring-emerald-200",
      staff: "bg-amber-100 text-amber-700 ring-amber-200",
    };
    const cls =
      map[role] || "bg-slate-100 text-slate-700 ring-slate-200";
    return (
      <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ${cls}`}>
        <FiUser className="opacity-70" /> {role || "user"}
      </span>
    );
  }

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold">👤 Người dùng</h1>

        <div className="flex flex-wrap gap-2">
          <label className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm shadow-sm">
            <FiSearch className="text-slate-500" />
            <input
              value={q}
              onChange={(e) => {
                setPage(1);
                setQ(e.target.value);
              }}
              placeholder="Tìm tên hoặc email…"
              className="w-56 bg-transparent outline-none"
            />
          </label>

          <select
            value={roleFilter}
            onChange={(e) => {
              setPage(1);
              setRoleFilter(e.target.value);
            }}
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm shadow-sm"
          >
            <option value="all">Tất cả vai trò</option>
            <option value="admin">Admin</option>
            <option value="staff">Staff</option>
            <option value="user">User</option>
          </select>

          <button
            onClick={() => {
              resetForm();
              setAdding(true);
            }}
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
                <Th>Họ tên</Th>
                <Th>Email</Th>
                <Th>Vai trò</Th>
                <Th>Ngày tạo</Th>
                <Th className="text-right pr-4">Thao tác</Th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i} className="border-t">
                    <Td><div className="h-4 w-40 animate-pulse rounded bg-slate-200" /></Td>
                    <Td><div className="h-4 w-56 animate-pulse rounded bg-slate-200" /></Td>
                    <Td><div className="h-5 w-20 animate-pulse rounded-full bg-slate-200" /></Td>
                    <Td><div className="h-4 w-28 animate-pulse rounded bg-slate-200" /></Td>
                    <Td className="text-right pr-4"><div className="ml-auto h-8 w-28 animate-pulse rounded bg-slate-200" /></Td>
                  </tr>
                ))
              ) : current.length ? (
                current.map((u) => (
                  <tr key={u.id} className="border-t hover:bg-slate-50/60">
                    <Td className="font-medium">{u.name || "—"}</Td>
                    <Td className="text-slate-600">{u.email}</Td>
                    <Td><RoleBadge role={u.role} /></Td>
                    <Td>{new Date(u.created_at).toLocaleDateString()}</Td>
                    <Td className="text-right pr-4">
                      <button
                        onClick={() => setEditing({ ...u })}
                        className="mr-2 inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-50"
                      >
                        <FiEdit2 /> Sửa
                      </button>
                      <button
                        onClick={() => setDeleting(u)}
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-rose-700"
                      >
                        <FiTrash2 /> Xoá
                      </button>
                    </Td>
                  </tr>
                ))
              ) : (
                <tr>
                  <Td colSpan={5} className="py-10 text-center text-slate-500">
                    Không có người dùng phù hợp
                  </Td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {!loading && totalPages > 1 && (
          <div className="flex items-center justify-between border-t bg-slate-50 px-4 py-3 text-sm">
            <span className="text-slate-500">
              Trang {page}/{totalPages} • {filtered.length} người dùng
            </span>
            <div className="flex gap-2">
              <PgBtn disabled={page === 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                Trước
              </PgBtn>
              <PgBtn disabled={page === totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
                Sau
              </PgBtn>
            </div>
          </div>
        )}
      </div>

      {/* Add Modal */}
      {adding && (
        <Modal onClose={() => setAdding(false)} title="Thêm người dùng">
          <form onSubmit={onCreate} className="space-y-3">
            <Field label="Họ tên">
              <input
                className="input"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Nguyễn Văn A"
              />
            </Field>
            <Field label="Email">
              <input
                className="input"
                type="email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="user@example.com"
              />
            </Field>
            <Field label="Vai trò">
              <select
                className="input"
                value={form.role}
                onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
              >
                <option value="user">User</option>
                <option value="staff">Staff</option>
                <option value="admin">Admin</option>
              </select>
            </Field>

            <div className="flex justify-end gap-2 pt-2">
              <BtnSecondary onClick={() => setAdding(false)} icon={<FiX />}>Hủy</BtnSecondary>
              <BtnPrimary type="submit" icon={<FiCheck />}>Lưu</BtnPrimary>
            </div>
          </form>
          <p className="mt-3 text-xs text-slate-500">
            *Chức năng này chỉ thêm bản ghi vào bảng <code>users</code>, không tạo tài khoản đăng nhập Supabase.
          </p>
        </Modal>
      )}

      {/* Edit Modal */}
      {editing && (
        <Modal onClose={() => setEditing(null)} title="Sửa thông tin">
          <form onSubmit={onUpdate} className="space-y-3">
            <Field label="Họ tên">
              <input
                className="input"
                value={editing.name || ""}
                onChange={(e) => setEditing((s) => ({ ...s, name: e.target.value }))}
              />
            </Field>
            <Field label="Email">
              <input
                className="input"
                type="email"
                value={editing.email || ""}
                onChange={(e) => setEditing((s) => ({ ...s, email: e.target.value }))}
              />
            </Field>
            <Field label="Vai trò">
              <select
                className="input"
                value={editing.role || "user"}
                onChange={(e) => setEditing((s) => ({ ...s, role: e.target.value }))}
              >
                <option value="user">User</option>
                <option value="staff">Staff</option>
                <option value="admin">Admin</option>
              </select>
            </Field>

            <div className="flex justify-end gap-2 pt-2">
              <BtnSecondary onClick={() => setEditing(null)} icon={<FiX />}>Hủy</BtnSecondary>
              <BtnPrimary type="submit" icon={<FiCheck />}>Lưu</BtnPrimary>
            </div>
          </form>
        </Modal>
      )}

      {/* Delete Confirm */}
      {deleting && (
        <Modal onClose={() => setDeleting(null)} title="Xác nhận xoá">
          <p className="text-sm text-slate-600">
            Bạn chắc chắn muốn xoá người dùng{" "}
            <span className="font-semibold text-slate-800">{deleting.name || deleting.email}</span>?
          </p>
          <div className="mt-4 flex justify-end gap-2">
            <BtnSecondary onClick={() => setDeleting(null)} icon={<FiX />}>Hủy</BtnSecondary>
            <button
              onClick={onDelete}
              className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-rose-700 active:scale-[0.98]"
            >
              <FiTrash2 /> Xoá
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

/* ---------- small components ---------- */

function Th({ children, className = "" }) {
  return (
    <th className={`p-3 text-left text-xs font-semibold uppercase tracking-wide ${className}`}>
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

function PgBtn({ children, disabled, onClick }) {
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={`rounded-lg px-3 py-1.5 text-sm ${
        disabled
          ? "bg-slate-100 text-slate-400"
          : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
      }`}
    >
      {children}
    </button>
  );
}

function Field({ label, children }) {
  return (
    <label className="block">
      <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</div>
      {children}
    </label>
  );
}

function Modal({ title, children, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/40" onClick={onClose} />
      <div className="relative w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-semibold">{title}</h3>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            title="Đóng"
          >
            <FiX />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function BtnPrimary({ children, icon, ...rest }) {
  return (
    <button
      {...rest}
      className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 active:scale-[0.98]"
    >
      {icon} {children}
    </button>
  );
}
function BtnSecondary({ children, icon, ...rest }) {
  return (
    <button
      {...rest}
      className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
    >
      {icon} {children}
    </button>
  );
}

/* Tailwind utility for inputs */
const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm outline-none focus:ring-2 focus:ring-slate-300";
