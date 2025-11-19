import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import {
  FiMenu,
  FiX,
  FiShoppingCart,
  FiUser,
  FiLogOut,
} from "react-icons/fi";

export default function Navbar({ session }) {
  const navigate = useNavigate();
  const [role, setRole] = useState(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    async function fetchRole() {
      if (!session?.user?.id) {
        setRole(null);
        return;
      }

      const { data, error } = await supabase
        .from("users")
        .select("role")
        .eq("auth_id", session.user.id)
        .single();

      if (error) {
        console.warn("Lỗi lấy role user:", error.message);
        setRole(null);
      } else {
        setRole(data?.role || null);
      }
    }

    fetchRole();
  }, [session]);

  async function handleLogout() {
    try {
      await supabase.auth.signOut();
    } catch (err) {
      // bỏ qua lỗi logout nhỏ
    } finally {
      setRole(null);
      setOpen(false);
      // 👉 Logout xong quay về trang sản phẩm
      navigate("/products");
    }
  }

  return (
    <nav className="sticky top-0 z-40 border-b border-slate-200 bg-white shadow-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        {/* Logo luôn về trang sản phẩm */}
        <Link
          to="/products"
          className="text-2xl font-extrabold tracking-tight text-pink-600"
        >
          ShopBanGiay
        </Link>

        {/* Toggle menu (mobile) */}
        <button
          onClick={() => setOpen((o) => !o)}
          className="inline-flex items-center justify-center rounded-lg p-2 text-slate-700 hover:bg-slate-100 sm:hidden"
        >
          {open ? <FiX className="text-xl" /> : <FiMenu className="text-xl" />}
        </button>

        {/* Desktop menu */}
        {session ? (
          <div className="hidden items-center gap-6 text-sm font-medium sm:flex">
            <Link to="/products" className="nav-link">
              Sản phẩm
            </Link>
            <Link to="/cart" className="nav-link flex items-center gap-1">
              <FiShoppingCart /> Giỏ hàng
            </Link>
            <Link to="/orders" className="nav-link">
              🧾 Đơn hàng
            </Link>
            <Link to="/profile" className="nav-link flex items-center gap-1">
              <FiUser /> Tài khoản
            </Link>
            {role === "admin" && (
              <Link
                to="/admin"
                className="nav-link font-semibold text-purple-600"
              >
                🛠️ Quản trị
              </Link>
            )}
            <button
              onClick={handleLogout}
              className="flex items-center gap-1 text-red-500 hover:underline"
            >
              <FiLogOut /> Logout
            </button>
          </div>
        ) : (
          // 👉 Chưa đăng nhập: chỉ hiện nút Đăng nhập
          <div className="hidden items-center gap-4 text-sm font-medium sm:flex">
            <Link to="/login" className="nav-link">
              Đăng nhập
            </Link>
          </div>
        )}
      </div>

      {/* Mobile dropdown */}
      {open && (
        <div className="border-t border-slate-200 bg-white sm:hidden">
          <div className="flex flex-col space-y-2 px-4 py-3">
            <Link
              to="/products"
              onClick={() => setOpen(false)}
              className="nav-link"
            >
              Sản phẩm
            </Link>

            {session ? (
              <>
                <Link
                  to="/cart"
                  onClick={() => setOpen(false)}
                  className="nav-link"
                >
                  Giỏ hàng
                </Link>
                <Link
                  to="/orders"
                  onClick={() => setOpen(false)}
                  className="nav-link"
                >
                  Đơn hàng
                </Link>
                <Link
                  to="/profile"
                  onClick={() => setOpen(false)}
                  className="nav-link"
                >
                  Tài khoản
                </Link>
                {role === "admin" && (
                  <Link
                    to="/admin"
                    onClick={() => setOpen(false)}
                    className="nav-link font-semibold text-purple-600"
                  >
                    🛠️ Quản trị
                  </Link>
                )}
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1 text-left text-red-500 hover:underline"
                >
                  <FiLogOut /> Logout
                </button>
              </>
            ) : (
              <Link
                to="/login"
                onClick={() => setOpen(false)}
                className="nav-link"
              >
                Đăng nhập
              </Link>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}

/* Gợi ý thêm vào src/index.css để dùng class nav-link:
.nav-link {
  @apply text-slate-700 hover:text-pink-600 transition-colors;
}
*/
