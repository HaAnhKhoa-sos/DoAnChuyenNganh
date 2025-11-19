import React, { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import {
  FiMenu,
  FiX,
  FiSliders,
  FiBarChart2,
  FiUsers,
  FiBox,
  FiArchive,
} from "react-icons/fi";

/** tiện gộp class */
function cn(...args) {
  return args.filter(Boolean).join(" ");
}

export default function AdminLayout() {
  const [open, setOpen] = useState(false);

  const navItems = [
    { to: "/admin", icon: <FiBarChart2 />, label: "Bảng điều khiển", end: true },
    { to: "/admin/users", icon: <FiUsers />, label: "Người dùng" },
    { to: "/admin/orders", icon: <FiArchive />, label: "Đơn hàng" },
    { to: "/admin/products", icon: <FiBox />, label: "Sản phẩm" },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      {/* Topbar (mobile) */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md md:hidden">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-3 py-3">
          <button
            aria-label="Mở menu quản trị"
            aria-expanded={open}
            onClick={() => setOpen(true)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 shadow-sm active:scale-[0.98]"
          >
            <FiMenu />
          </button>
          <div className="flex items-center gap-2 text-slate-700">
            <FiSliders />
            <span className="font-semibold">Quản trị</span>
          </div>
          <div className="w-10" />
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl grid-cols-12 gap-6 px-3 py-6 md:px-4 lg:px-6">
        {/* Sidebar (desktop) */}
        <aside className="sticky top-6 col-span-12 hidden self-start md:col-span-4 lg:col-span-3 md:block">
          <Sidebar navItems={navItems} />
        </aside>

        {/* Drawer (mobile) */}
        {open && (
          <div
            className="fixed inset-0 z-50 md:hidden"
            role="dialog"
            aria-modal="true"
          >
            <div
              className="absolute inset-0 bg-slate-900/40"
              onClick={() => setOpen(false)}
            />
            <div className="absolute left-0 top-0 h-full w-[84%] max-w-[320px] bg-slate-900 text-slate-100 shadow-xl">
              <div className="flex items-center justify-between px-4 py-4">
                <div className="flex items-center gap-2">
                  <FiSliders />
                  <span className="font-semibold">Quản trị</span>
                </div>
                <button
                  aria-label="Đóng menu"
                  onClick={() => setOpen(false)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800/60 text-slate-200"
                >
                  <FiX />
                </button>
              </div>
              <nav className="px-2 pb-4">
                {navItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        "mt-1 flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] transition",
                        isActive
                          ? "bg-white text-slate-900"
                          : "text-slate-200 hover:bg-slate-800/60"
                      )
                    }
                  >
                    <span className="text-[18px]">{item.icon}</span>
                    <span>{item.label}</span>
                  </NavLink>
                ))}
              </nav>
            </div>
          </div>
        )}

        {/* Main */}
        <main className="col-span-12 md:col-span-8 lg:col-span-9">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 lg:p-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

function Sidebar({ navItems }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-4">
        <FiSliders className="text-slate-600" />
        <h2 className="text-base font-semibold text-slate-700">Quản trị</h2>
      </div>
      <nav className="p-2">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cn(
                "mt-1 flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] transition",
                isActive
                  ? "bg-slate-100 text-slate-900"
                  : "text-slate-600 hover:bg-slate-50"
              )
            }
          >
            <span className="text-[18px]">{item.icon}</span>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
