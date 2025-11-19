import React, { useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { motion } from "framer-motion";
import {
  FiShoppingBag,
  FiDollarSign,
  FiUsers,
  FiBox,
  FiAlertCircle,
  FiRefreshCw,
  FiCalendar,
} from "react-icons/fi";
import dayjs from "dayjs";

// ===== Helpers
const VND = new Intl.NumberFormat("vi-VN");
const fmt = (d) => dayjs(d).format("YYYY-MM-DD");

function rangeDays(start, end) {
  const s = dayjs(start).startOf("day");
  const e = dayjs(end).startOf("day");
  const arr = [];
  for (let d = s; !d.isAfter(e); d = d.add(1, "day")) arr.push(d);
  return arr;
}

export default function AdminDashboard() {
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [users, setUsers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  // ---- Date filters (default: 7 ngày gần nhất)
  const [startDate, setStartDate] = useState(fmt(dayjs().subtract(6, "day")));
  const [endDate, setEndDate] = useState(fmt(dayjs()));

  async function fetchData() {
    setLoading(true);
    setErr("");
    try {
      const [
        { data: ordersData, error: e1 },
        { data: productsData, error: e2 },
        { data: usersData, error: e3 },
      ] = await Promise.all([
        supabase
          .from("orders")
          .select("id, total_amount, status, created_at")
          .gte("created_at", `${startDate} 00:00:00`)
          .lte("created_at", `${endDate} 23:59:59`),
        supabase.from("products").select("id"),
        supabase.from("users").select("id"),
      ]);

      if (e1 || e2 || e3) throw e1 || e2 || e3;

      setOrders(ordersData || []);
      setProducts(productsData || []);
      setUsers(usersData || []);
    } catch (e) {
      setErr(e?.message || "Không thể tải dữ liệu");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startDate, endDate]);

  // ---- Metrics
  const totalRevenue = useMemo(
    () =>
      (orders || [])
        .filter((o) => o.status === "confirmed")
        .reduce((sum, o) => sum + Number(o.total_amount || 0), 0),
    [orders]
  );

  const statusCount = useMemo(() => {
    const map = { pending: 0, confirmed: 0, cancelled: 0, shipping: 0, completed: 0 };
    orders.forEach((o) => (map[o.status] = (map[o.status] || 0) + 1));
    return map;
  }, [orders]);

  // ---- Revenue per day for chart
  const dailySeries = useMemo(() => {
    const days = rangeDays(startDate, endDate);
    const bucket = Object.fromEntries(days.map((d) => [fmt(d), 0]));
    orders.forEach((o) => {
      if (o.status === "confirmed") {
        const k = fmt(o.created_at);
        if (bucket[k] != null) bucket[k] += Number(o.total_amount || 0);
      }
    });
    return days.map((d) => ({ date: fmt(d), value: bucket[fmt(d)] || 0 }));
  }, [orders, startDate, endDate]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white dark:from-slate-900 dark:to-slate-950">
      <div className="mx-auto max-w-7xl px-4 py-8">
        {/* Header */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              📊 Bảng điều khiển tổng quan
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Doanh thu và đơn hàng theo khoảng thời gian.
            </p>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <QuickRange onPick={(d) => {
              const now = dayjs();
              setStartDate(fmt(now.subtract(d - 1, "day")));
              setEndDate(fmt(now));
            }} />
            <DateInput
              label="Từ"
              value={startDate}
              onChange={(v) => setStartDate(v)}
            />
            <DateInput
              label="Đến"
              value={endDate}
              onChange={(v) => setEndDate(v)}
            />
            <button
              onClick={fetchData}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              title="Làm mới"
            >
              <FiRefreshCw className="animate-spin-slow" />
              Làm mới
            </button>
          </div>
        </div>

        {/* Error */}
        {err && (
          <div className="mb-6 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-700 dark:border-red-800/60 dark:bg-red-900/30 dark:text-red-200">
            <FiAlertCircle className="text-lg" />
            <span>{err}</span>
          </div>
        )}

        {/* Metrics */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            loading={loading}
            icon={<FiShoppingBag />}
            title="Tổng đơn hàng"
            value={orders.length}
            gradient="from-blue-500 to-indigo-500"
          />
          <MetricCard
            loading={loading}
            icon={<FiDollarSign />}
            title="Doanh thu đã xác nhận"
            value={`${VND.format(totalRevenue)}₫`}
            gradient="from-emerald-500 to-teal-500"
          />
          <MetricCard
            loading={loading}
            icon={<FiBox />}
            title="Sản phẩm"
            value={products.length}
            gradient="from-amber-500 to-orange-500"
          />
          <MetricCard
            loading={loading}
            icon={<FiUsers />}
            title="Người dùng"
            value={users.length}
            gradient="from-fuchsia-500 to-pink-500"
          />
        </div>

        {/* Revenue Chart */}
        <Section title="Biểu đồ doanh thu (đã xác nhận)">
          <RevenueChart loading={loading} data={dailySeries} />
        </Section>

        {/* Orders breakdown */}
        <Section title="Tình trạng đơn hàng">
          {loading ? (
            <SkeletonRow />
          ) : (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
              <BadgeStat label="Chờ xử lý" value={statusCount.pending || 0} />
              <BadgeStat label="Đã xác nhận" value={statusCount.confirmed || 0} />
              <BadgeStat label="Đang giao" value={statusCount.shipping || 0} />
              <BadgeStat label="Hoàn tất" value={statusCount.completed || 0} />
              <BadgeStat label="Đã hủy" value={statusCount.cancelled || 0} />
            </div>
          )}
        </Section>
      </div>
    </div>
  );
}

/* ----------------------- UI subcomponents ----------------------- */

function MetricCard({ title, value, icon, gradient, loading }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
    >
      <div
        className={`pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-xl bg-gradient-to-br ${gradient} opacity-10 blur-2xl transition-all group-hover:opacity-20`}
      />
      <div className="flex items-start justify-between">
        <div className="rounded-xl bg-slate-100 p-3 text-xl text-slate-700 shadow-inner dark:bg-slate-800 dark:text-slate-200">
          {icon}
        </div>
        <div className="text-right">
          <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">{title}</p>
          {loading ? (
            <div className="mt-2 h-7 w-24 animate-pulse rounded-md bg-slate-200 dark:bg-slate-700" />
          ) : (
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100">{value}</p>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function Section({ title, children }) {
  return (
    <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <h2 className="mb-4 text-base font-semibold text-slate-800 dark:text-slate-100">{title}</h2>
      {children}
    </div>
  );
}

function BadgeStat({ label, value }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-20%" }}
      transition={{ duration: 0.25 }}
      className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm shadow-sm dark:border-slate-800 dark:bg-slate-800/60"
    >
      <span className="text-slate-600 dark:text-slate-300">{label}</span>
      <span className="rounded-md bg-white px-2 py-0.5 text-sm font-semibold text-slate-900 shadow ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-100 dark:ring-slate-700">
        {value}
      </span>
    </motion.div>
  );
}

function SkeletonRow() {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
      {Array.from({ length: 5 }).map((_, i) => (
        <div
          key={i}
          className="h-12 animate-pulse rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-800"
        />
      ))}
    </div>
  );
}

function DateInput({ label, value, onChange }) {
  return (
    <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
      <FiCalendar />
      <span className="hidden sm:block text-slate-600 dark:text-slate-300">{label}</span>
      <input
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="bg-transparent outline-none"
      />
    </label>
  );
}

function QuickRange({ onPick }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-1 shadow-sm dark:border-slate-700 dark:bg-slate-800">
      <div className="flex gap-1">
        {[
          { d: 7, label: "7N" },
          { d: 14, label: "14N" },
          { d: 30, label: "30N" },
        ].map((r) => (
          <button
            key={r.d}
            onClick={() => onPick(r.d)}
            className="rounded-lg px-3 py-1 text-sm text-slate-600 hover:bg-slate-100 active:scale-[0.98] dark:text-slate-300 dark:hover:bg-slate-700/60"
            title={`Khoảng ${r.d} ngày`}
          >
            {r.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ----------------------- Revenue Chart (SVG) ----------------------- */
function RevenueChart({ data, loading }) {
  // Guard
  const values = data?.map((d) => d.value) ?? [];
  const max = Math.max(1, ...values);
  const padding = { x: 28, y: 24 };
  const W = 920;
  const H = 260;
  const innerW = W - padding.x * 2;
  const innerH = H - padding.y * 2;

  // Points
  const n = Math.max(1, data?.length || 0);
  const pts = (data || []).map((d, i) => {
    const x = padding.x + (innerW * i) / (n - 1 || 1);
    const y = padding.y + innerH * (1 - (d.value || 0) / max);
    return { ...d, x, y };
  });

  // Path
  const path = pts
    .map((p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `L ${p.x} ${p.y}`))
    .join(" ");

  const [hover, setHover] = useState(null);

  if (loading) {
    return (
      <div className="h-[260px] w-full animate-pulse rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-800" />
    );
  }

  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
        {/* bg */}
        <rect x="0" y="0" width={W} height={H} rx="16" className="fill-white dark:fill-slate-900" />
        {/* grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((p, i) => {
          const y = padding.y + innerH * p;
          return (
            <line
              key={i}
              x1={padding.x}
              x2={W - padding.x}
              y1={y}
              y2={y}
              className="stroke-slate-200 dark:stroke-slate-800"
            />
          );
        })}
        {/* area fill */}
        <path
          d={`${path} L ${W - padding.x} ${H - padding.y} L ${padding.x} ${H - padding.y} Z`}
          className="fill-emerald-100/60 dark:fill-emerald-400/10"
        />
        {/* line */}
        <path d={path} className="stroke-emerald-500 dark:stroke-emerald-400" strokeWidth="2.5" fill="none" />
        {/* points + hover */}
        {pts.map((p, i) => (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r="3.5" className="fill-emerald-600 dark:fill-emerald-300" />
            <rect
              x={p.x - innerW / (n * 2)}
              y={padding.y}
              width={innerW / n}
              height={innerH}
              className="fill-transparent cursor-pointer"
              onMouseEnter={() => setHover(p)}
              onMouseLeave={() => setHover(null)}
            />
          </g>
        ))}
        {/* axes labels (Y, 0 -> max) */}
        {[0, 0.5, 1].map((p, i) => {
          const y = padding.y + innerH * (1 - p);
          const val = Math.round(max * p);
          return (
            <text
              key={i}
              x={8}
              y={y + 4}
              className="fill-slate-500 dark:fill-slate-400 text-[10px]"
            >{`${VND.format(val)}₫`}</text>
          );
        })}
        {/* tooltip */}
        {hover && (
          <>
            <line
              x1={hover.x}
              x2={hover.x}
              y1={padding.y}
              y2={H - padding.y}
              className="stroke-slate-300 dark:stroke-slate-700"
            />
            <g transform={`translate(${hover.x + 8}, ${hover.y - 30})`}>
              <rect
                x="0"
                y="0"
                rx="6"
                width="150"
                height="44"
                className="fill-slate-800/90 dark:fill-slate-700/90"
              />
              <text x="8" y="18" className="fill-white text-[12px]">{dayjs(hover.date).format("DD/MM/YYYY")}</text>
              <text x="8" y="34" className="fill-white text-[12px] font-semibold">
                {VND.format(hover.value)}₫
              </text>
            </g>
          </>
        )}
      </svg>
    </div>
  );
}

/* ----------------------- Tailwind helpers -----------------------
Thêm vào CSS global (ví dụ src/index.css) nếu bạn muốn hiệu ứng quay chậm:
@keyframes spin-slow { to { transform: rotate(360deg) } }
.animate-spin-slow { animation: spin-slow 2.5s linear infinite; }
------------------------------------------------------------------ */
