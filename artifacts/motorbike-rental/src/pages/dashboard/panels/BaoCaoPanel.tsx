import { useState, useEffect, useRef, useCallback, Fragment } from "react";
import {
  BarChart, Bar, AreaChart, Area, PieChart, Pie, Cell,
  LineChart, Line, ComposedChart, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import {
  LayoutDashboard, Users, Bike, FileText, ClipboardList, MessageSquare,
  BarChart2, Bell, Wrench, UserCheck, Shield, ChevronLeft, ChevronRight,
  Plus, Trash2, Star, X, Send, Calendar, CheckCircle, AlertTriangle,
  Clock, CreditCard, Tag, Image, LogOut, Sun, Moon, Package, Database,
  Activity, TrendingUp, Check, Ban, RefreshCw, RotateCcw, Eye, Save, Settings,
  Search, Download, History, MapPin, Phone, Mail, Globe, Play, ChevronDown, Sparkles,
  UserPlus, DollarSign, Pencil, Calculator, ArrowRight, Paperclip, Lock,
  CheckCircle2, Zap, AlertCircle, ImagePlus, Loader2, ExternalLink,
} from "lucide-react";
import {
  BASE, API, fmt, fmtCurrency, fmtDate, fmtTime,
  STATUS_LABELS, STATUS_COLORS, TINH_TRANG_LABELS,
  Badge, StatCard, SectionHeader, Btn, Table, Modal,
  FieldInput, FieldSelect, FieldTextarea,
  authFetch, useFetch, FilterPills, FilterCards, Spinner, Pagination,
  XE_LOAI_LBL, PIE_COLORS, REPORT_TABS,
  BAOTRI_LOAI_LBL, CONGVIEC_LOAI_LBL,
  PRIORITY_LBL, PRIORITY_COLOR,
  DON_STATUS_LBL, XE_STATUS_LBL, TICKET_STATUS_LBL, BAOTRI_STATUS_LBL, CONGVIEC_STATUS_LBL,
  exportXLSX,
} from "./shared";

function ChartCard({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-white dark:bg-gray-800 rounded-xl p-5 border border-gray-100 dark:border-gray-700 ${className}`}>
      <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-200 mb-4">{title}</h3>
      {children}
    </div>
  );
}

function PieLegend({ data, colors }: { data: { name: string; value: number }[]; colors: string[] }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <div className="flex flex-col justify-center gap-1.5 min-w-0">
      {data.map((d, i) => (
        <div key={i} className="flex items-center gap-2 text-xs min-w-0">
          <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: colors[i % colors.length] }} />
          <span className="text-gray-600 dark:text-gray-400 truncate flex-1">{d.name}</span>
          <span className="font-semibold text-gray-800 dark:text-gray-200 flex-shrink-0">{d.value}</span>
          <span className="text-gray-400 flex-shrink-0">({total > 0 ? Math.round((d.value / total) * 100) : 0}%)</span>
        </div>
      ))}
    </div>
  );
}

// ── Filter Bar ───────────────────────────────────────────────────────────────
interface FilterState { start: Date; end: Date; topN: number; compareYoY: boolean; }

function defaultFilter(): FilterState {
  const now = new Date();
  const start = new Date(now); start.setDate(now.getDate() - 29); start.setHours(0, 0, 0, 0);
  return { start, end: new Date(), topN: 10, compareYoY: false };
}

function FilterBar({ filter, onChange }: { filter: FilterState; onChange: (f: FilterState) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const fn = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", fn);
    return () => document.removeEventListener("mousedown", fn);
  }, []);

  const toStr = (d: Date) => d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });
  const toInput = (d: Date) => { try { return d.toISOString().slice(0, 10); } catch { return ""; } };
  const set = (s: Date, e: Date) => { onChange({ ...filter, start: s, end: e }); setOpen(false); };
  const now = new Date();

  const presets = [
    { label: "Hôm nay", fn: () => { const s = new Date(now); s.setHours(0,0,0,0); set(s, new Date()); } },
    { label: "Hôm qua", fn: () => { const d = new Date(now); d.setDate(d.getDate()-1); const s = new Date(d); s.setHours(0,0,0,0); const e = new Date(d); e.setHours(23,59,59,999); set(s, e); } },
    { label: "7 ngày qua", fn: () => { const s = new Date(now); s.setDate(s.getDate()-6); s.setHours(0,0,0,0); set(s, new Date()); } },
    { label: "30 ngày qua", fn: () => { const s = new Date(now); s.setDate(s.getDate()-29); s.setHours(0,0,0,0); set(s, new Date()); } },
    { label: "Tháng này", fn: () => { const s = new Date(now.getFullYear(), now.getMonth(), 1); set(s, new Date()); } },
    { label: "Tháng trước", fn: () => { const s = new Date(now.getFullYear(), now.getMonth()-1, 1); const e = new Date(now.getFullYear(), now.getMonth(), 0); e.setHours(23,59,59,999); set(s, e); } },
    { label: "Quý này", fn: () => { const q = Math.floor(now.getMonth()/3); const s = new Date(now.getFullYear(), q*3, 1); set(s, new Date()); } },
    { label: "Năm nay", fn: () => { const s = new Date(now.getFullYear(), 0, 1); set(s, new Date()); } },
  ];

  return (
    <div className="flex flex-wrap items-center gap-2" ref={ref}>
      <div className="relative">
        <button onClick={() => setOpen(o => !o)}
          className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:border-primary/50 transition-colors shadow-sm">
          <Calendar className="w-3.5 h-3.5 text-gray-400" />
          <span>{toStr(filter.start)} — {toStr(filter.end)}</span>
          <ChevronDown className="w-3 h-3 text-gray-400" />
        </button>
        {open && (
          <div className="absolute top-full left-0 mt-1 z-50 flex bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-xl shadow-2xl overflow-hidden min-w-max">
            <div className="w-36 border-r border-gray-100 dark:border-gray-700 py-2">
              <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 px-3 py-1 uppercase tracking-wide">Lọc nhanh</p>
              {presets.map(p => (
                <button key={p.label} onClick={p.fn}
                  className="w-full text-left text-xs px-3 py-2 hover:bg-primary/5 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 transition-colors">
                  {p.label}
                </button>
              ))}
            </div>
            <div className="p-4 space-y-3 w-52">
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">Chọn khoảng ngày</p>
              <div>
                <p className="text-xs text-gray-400 mb-1">Từ ngày</p>
                <input type="date" value={toInput(filter.start)}
                  onChange={e => e.target.value && onChange({ ...filter, start: new Date(e.target.value + "T00:00:00") })}
                  className="w-full text-xs border border-gray-200 dark:border-gray-600 rounded-lg px-2 py-1.5 bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-1 focus:ring-primary/40" />
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-1">Đến ngày</p>
                <input type="date" value={toInput(filter.end)}
                  onChange={e => { if (e.target.value) { const d = new Date(e.target.value + "T23:59:59"); onChange({ ...filter, end: d }); } }}
                  className="w-full text-xs border border-gray-200 dark:border-gray-600 rounded-lg px-2 py-1.5 bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-1 focus:ring-primary/40" />
              </div>
              <button onClick={() => setOpen(false)}
                className="w-full py-1.5 text-xs font-medium rounded-lg bg-primary text-white hover:bg-primary/90 transition-colors">
                Áp dụng
              </button>
            </div>
          </div>
        )}
      </div>
      <label className="flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-400 cursor-pointer select-none">
        <input type="checkbox" checked={filter.compareYoY}
          onChange={e => onChange({ ...filter, compareYoY: e.target.checked })}
          className="rounded border-gray-300" />
        So sánh cùng kỳ năm trước
      </label>
      <div className="flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-400">
        <span>Top</span>
        <input type="number" value={filter.topN} min={3} max={50}
          onChange={e => onChange({ ...filter, topN: Math.min(50, Math.max(3, parseInt(e.target.value) || 10)) })}
          className="w-14 text-center border border-gray-200 dark:border-gray-600 rounded-lg px-2 py-1 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 text-xs focus:outline-none focus:ring-1 focus:ring-primary/40" />
      </div>
    </div>
  );
}

function GrowthBadge({ v }: { v: number }) {
  if (!v && v !== 0) return null;
  const up = v >= 0;
  return (
    <span className={`inline-flex items-center gap-0.5 text-xs font-semibold px-1.5 py-0.5 rounded-full ${up ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"}`}>
      {up ? "▲" : "▼"} {Math.abs(v)}%
    </span>
  );
}

// ── Tab: Tổng quan ───────────────────────────────────────────────────────────
function TabTongQuan({ data, stats }: { data?: any; stats: any }) {
  const trend = data?.trend || [];
  const revByHang = (data?.revenue_by_hang || []).map((x: any) => ({ name: x.hang_xe || "Khác", value: Number(x.doanh_thu) }));
  const revByKhach = (data?.revenue_by_khach || []).map((x: any) => ({ name: x.ten || "Ẩn danh", value: Number(x.doanh_thu) }));

  const csvData = trend.map((r: any) => ({ "Kỳ": r.label, "Doanh thu": r.doanh_thu, "Số đơn": r.don }));

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard title="Tổng doanh thu" value={fmtCurrency(data?.summary?.doanh_thu ?? stats?.doanh_thu_thang ?? 0)} icon={DollarSign} color="bg-green-500" />
        <StatCard title="Tổng đơn thuê" value={data?.summary?.don ?? stats?.tong_don ?? 0} sub={`${stats?.don_dang_thue || 0} đang thuê`} icon={ClipboardList} color="bg-blue-500" />
        <StatCard title="Tổng khách hàng" value={data?.summary?.khach ?? stats?.tong_khach ?? 0} icon={Users} color="bg-cyan-500" />
        <StatCard title="Tổng xe" value={data?.summary?.xe ?? stats?.tong_xe ?? 0} sub={`${stats?.xe_san_sang || 0} sẵn sàng`} icon={Bike} color="bg-purple-500" />
        <StatCard title="Chi phí bảo trì" value={fmtCurrency(data?.summary?.chi_phi_baotri ?? 0)} icon={Wrench} color="bg-orange-500" />
      </div>
      <ChartCard title="Doanh thu theo thời gian">
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={trend} margin={{ top: 0, right: 0, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="grTQ" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
            <XAxis dataKey="label" tick={{ fontSize: 10 }} />
            <YAxis tick={{ fontSize: 10 }} tickFormatter={v => fmt(v)} />
            <Tooltip formatter={(v: any) => [fmtCurrency(Number(v)), "Doanh thu"]} />
            <Area type="monotone" dataKey="doanh_thu" stroke="#22c55e" fill="url(#grTQ)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </ChartCard>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {revByHang.length > 0 && (
          <ChartCard title="Doanh số theo hãng xe">
            <ResponsiveContainer width="100%" height={Math.max(160, revByHang.length * 30)}>
              <BarChart data={revByHang} layout="vertical" margin={{ top: 0, right: 10, left: 5, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
                <XAxis type="number" tick={{ fontSize: 9 }} tickFormatter={v => fmt(v)} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={65} />
                <Tooltip formatter={(v: any) => [fmtCurrency(v), "Doanh thu"]} />
                <Bar dataKey="value" fill="#3b82f6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}
        {revByKhach.length > 0 && (
          <ChartCard title="Doanh thu theo khách hàng">
            <ResponsiveContainer width="100%" height={Math.max(160, revByKhach.length * 30)}>
              <BarChart data={revByKhach} layout="vertical" margin={{ top: 0, right: 10, left: 5, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
                <XAxis type="number" tick={{ fontSize: 9 }} tickFormatter={v => fmt(v)} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={80} />
                <Tooltip formatter={(v: any) => [fmtCurrency(v), "Doanh thu"]} />
                <Bar dataKey="value" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}
      </div>
      <div className="flex justify-end">
        <button onClick={() => exportXLSX("tongquan.xlsx", csvData, "Tổng quan")}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400 transition-colors">
          <Download className="w-3.5 h-3.5" />Xuất Excel
        </button>
      </div>
    </div>
  );
}

// ── Tab: Doanh thu ───────────────────────────────────────────────────────────
function TabDoanhThu({ data }: { data: any }) {
  const trend = data?.trend || [];
  const comparison = data?.comparison || [];
  const byKhach = (data?.by_khach || []).map((x: any) => ({ name: x.ten || "Ẩn danh", value: Number(x.doanh_thu) }));
  const byHangXe = (data?.by_hang_xe || []).map((x: any) => ({ name: x.hang_xe || "Khác", value: Number(x.doanh_thu) }));
  const byMethod = (data?.by_phuong_thuc || []).map((x: any) => ({ name: x.phuong_thuc || "Khác", value: Number(x.value) }));
  const transactions = data?.transactions || [];
  const growth = data?.growth ?? 0;
  const revByXe = (data?.rev_by_xe || []).map((x: any) => ({ name: x.ten_xe || x.bien_so || "—", value: Number(x.doanh_thu), so_luot: Number(x.so_luot) }));
  const congNoList = data?.cong_no_list || [];
  const tongNoChuaThu = data?.tong_no_chua_thu ?? 0;
  const duKien = data?.du_kien_doanh_thu ?? 0;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard title="Tổng doanh thu" value={fmtCurrency(data?.tong_doanh_thu ?? 0)} icon={DollarSign} color="bg-green-500" />
        <StatCard title="Số đơn thuê" value={data?.so_don ?? 0} icon={ClipboardList} color="bg-blue-500" />
        <StatCard title="Giá trị đơn TB" value={fmtCurrency(data?.avg_don ?? 0)} icon={TrendingUp} color="bg-purple-500" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-100 dark:border-gray-700 flex flex-col justify-between">
          <div className="flex items-center gap-2 mb-1">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${growth >= 0 ? "bg-green-500" : "bg-red-500"}`}>
              <Activity className="w-4 h-4 text-white" />
            </div>
            <span className="text-xs text-gray-500 dark:text-gray-400">Tăng trưởng DT</span>
          </div>
          <div className="flex items-end gap-2">
            <span className="text-xl font-bold text-gray-800 dark:text-white">{growth >= 0 ? "+" : ""}{growth}%</span>
            <span className="text-xs text-gray-400 mb-0.5">so kỳ trước</span>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-red-100 dark:border-red-800/40 flex flex-col justify-between">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-8 h-8 rounded-lg bg-red-500 flex items-center justify-center"><AlertCircle className="w-4 h-4 text-white" /></div>
            <span className="text-xs text-gray-500 dark:text-gray-400">Công nợ chưa thu</span>
          </div>
          <span className="text-lg font-bold text-red-600 dark:text-red-400">{fmtCurrency(tongNoChuaThu)}</span>
          <span className="text-xs text-gray-400">{congNoList.length} hóa đơn</span>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-blue-100 dark:border-blue-800/40 flex flex-col justify-between">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-8 h-8 rounded-lg bg-blue-500 flex items-center justify-center"><Zap className="w-4 h-4 text-white" /></div>
            <span className="text-xs text-gray-500 dark:text-gray-400">Dự kiến tháng tới</span>
          </div>
          <span className="text-lg font-bold text-blue-600 dark:text-blue-400">{fmtCurrency(duKien)}</span>
          <span className="text-xs text-gray-400">Từ đơn đang chạy</span>
        </div>
      </div>

      <ChartCard title="Doanh thu theo thời gian">
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={trend} margin={{ top: 0, right: 0, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="grDT2" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#22c55e" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
            <XAxis dataKey="label" tick={{ fontSize: 10 }} />
            <YAxis tick={{ fontSize: 10 }} tickFormatter={v => fmt(v)} />
            <Tooltip formatter={(v: any) => [fmtCurrency(v), "Doanh thu"]} />
            <Area type="monotone" dataKey="doanh_thu" stroke="#22c55e" fill="url(#grDT2)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </ChartCard>

      {comparison.length > 0 && (
        <ChartCard title="So sánh doanh thu: kỳ này vs kỳ trước">
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={comparison} margin={{ top: 0, right: 0, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
              <XAxis dataKey="label" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} tickFormatter={v => fmt(v)} />
              <Tooltip formatter={(v: any, name: string) => [fmtCurrency(v), name === "ky_nay" ? "Kỳ này" : "Kỳ trước"]} />
              <Legend formatter={(v: string) => v === "ky_nay" ? "Kỳ này" : "Kỳ trước"} />
              <Line type="monotone" dataKey="ky_nay" stroke="#22c55e" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="ky_truoc" stroke="#3b82f6" strokeWidth={2} dot={false} strokeDasharray="5 3" />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {byKhach.length > 0 && (
          <ChartCard title="Doanh thu theo khách hàng">
            <ResponsiveContainer width="100%" height={Math.max(160, byKhach.length * 28)}>
              <BarChart data={byKhach} layout="vertical" margin={{ top: 0, right: 10, left: 5, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
                <XAxis type="number" tick={{ fontSize: 9 }} tickFormatter={v => fmt(v)} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 9 }} width={80} />
                <Tooltip formatter={(v: any) => [fmtCurrency(v), "Doanh thu"]} />
                <Bar dataKey="value" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}
        {byHangXe.length > 0 && (
          <ChartCard title="Doanh thu theo hãng xe">
            <ResponsiveContainer width="100%" height={Math.max(160, byHangXe.length * 28)}>
              <BarChart data={byHangXe} layout="vertical" margin={{ top: 0, right: 10, left: 5, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
                <XAxis type="number" tick={{ fontSize: 9 }} tickFormatter={v => fmt(v)} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={65} />
                <Tooltip formatter={(v: any) => [fmtCurrency(v), "Doanh thu"]} />
                <Bar dataKey="value" fill="#22c55e" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}
      </div>

      {byMethod.length > 0 && (
        <ChartCard title="Phân bố phương thức thanh toán">
          <div className="flex items-center gap-4">
            <ResponsiveContainer width="40%" height={150}>
              <PieChart>
                <Pie data={byMethod} cx="50%" cy="50%" innerRadius={35} outerRadius={58} dataKey="value" paddingAngle={3}>
                  {byMethod.map((_: any, i: number) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v: any) => [fmtCurrency(v)]} />
              </PieChart>
            </ResponsiveContainer>
            <PieLegend data={byMethod} colors={PIE_COLORS} />
          </div>
        </ChartCard>
      )}

      {revByXe.length > 0 && (
        <ChartCard title="Doanh thu theo từng xe cụ thể">
          <ResponsiveContainer width="100%" height={Math.max(160, revByXe.length * 28)}>
            <BarChart data={revByXe} layout="vertical" margin={{ top: 0, right: 10, left: 5, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
              <XAxis type="number" tick={{ fontSize: 9 }} tickFormatter={v => fmt(v)} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 9 }} width={110} />
              <Tooltip formatter={(v: any) => [fmtCurrency(v), "Doanh thu"]} />
              <Bar dataKey="value" fill="#06b6d4" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      )}

      {transactions.length > 0 && (
        <ChartCard title="Bảng tổng hợp giao dịch">
          <div className="overflow-x-auto max-h-72 overflow-y-auto">
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-white dark:bg-gray-800">
                <tr className="border-b dark:border-gray-700">
                  {["Mã HĐ", "Khách hàng", "Ngày đặt", "Số tiền", "TT thanh toán", "Trạng thái"].map(h => (
                    <th key={h} className="text-left py-2 px-2 font-semibold text-gray-500 dark:text-gray-400">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {transactions.map((t: any, i: number) => (
                  <tr key={i} className="border-b dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700/30">
                    <td className="py-2 px-2 font-mono text-primary">#{t.id_hoa_don}</td>
                    <td className="py-2 px-2 font-medium text-gray-800 dark:text-gray-200">{t.ten_khach}</td>
                    <td className="py-2 px-2 text-gray-500">{t.ngay_dat ? fmtDate(t.ngay_dat) : "—"}</td>
                    <td className="py-2 px-2 font-semibold text-green-600">{fmtCurrency(t.so_tien)}</td>
                    <td className="py-2 px-2 text-gray-500">{t.loai_tt || "—"}</td>
                    <td className="py-2 px-2">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${t.trang_thai === "da_thanh_toan" ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" : "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400"}`}>
                        {t.trang_thai === "da_thanh_toan" ? "Đã TT" : "Chờ TT"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex justify-end mt-3">
            <button onClick={() => exportXLSX("giao-dich.xlsx", transactions.map((t: any) => ({ "Mã hóa đơn": t.id_hoa_don, "Khách hàng": t.ten_khach, "Ngày giao dịch": t.ngay_dat, "Số tiền (đ)": Number(t.so_tien || 0), "Phương thức": t.loai_tt, "Trạng thái": t.trang_thai })), "Giao dịch")}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400 transition-colors">
              <Download className="w-3.5 h-3.5" />Xuất Excel
            </button>
          </div>
        </ChartCard>
      )}

      {congNoList.length > 0 && (
        <ChartCard title={`Công nợ chưa thu (${congNoList.length} hóa đơn — ${fmtCurrency(tongNoChuaThu)})`}>
          <div className="overflow-x-auto max-h-60 overflow-y-auto">
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-white dark:bg-gray-800">
                <tr className="border-b dark:border-gray-700">
                  {["Mã HĐ", "Đơn #", "Khách hàng", "Số tiền", "Ngày tạo"].map(h => (
                    <th key={h} className="text-left py-2 px-2 font-semibold text-gray-500 dark:text-gray-400">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {congNoList.map((t: any, i: number) => (
                  <tr key={i} className="border-b dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700/30">
                    <td className="py-2 px-2 font-mono text-red-600 dark:text-red-400">#{t.id_hoadon}</td>
                    <td className="py-2 px-2 text-gray-500">#{t.id_don}</td>
                    <td className="py-2 px-2 font-medium text-gray-800 dark:text-gray-200">{t.ten_khach || "—"}</td>
                    <td className="py-2 px-2 font-semibold text-red-600 dark:text-red-400">{fmtCurrency(t.tong_tien)}</td>
                    <td className="py-2 px-2 text-gray-400">{t.thoi_gian ? fmtDate(t.thoi_gian) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ChartCard>
      )}
    </div>
  );
}

// ── Tab: Đơn thuê ────────────────────────────────────────────────────────────
function TabDonThue({ data }: { data: any }) {
  const trend = data?.trend || [];
  const byStatus = (data?.by_status || []).map((x: any) => ({ name: DON_STATUS_LBL[x.trang_thai] || x.trang_thai, value: x.value }));
  const byHangXe = (data?.by_hang_xe || []).map((x: any) => ({ name: x.hang_xe || "Khác", value: Number(x.so_don) }));
  const byLoaiXe = (data?.by_loai_xe || []).map((x: any) => ({ name: XE_LOAI_LBL[x.loai_xe] || x.loai_xe || "Khác", value: Number(x.so_don) }));
  const byKhach = (data?.by_khach || []).map((x: any) => ({ name: x.ten || "Ẩn danh", value: Number(x.so_don) }));
  const byKhungGio = data?.by_khung_gio || [];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard title="Tổng đơn thuê" value={data?.tong ?? 0} icon={ClipboardList} color="bg-blue-500" />
        <StatCard title="Đang thuê" value={data?.dang_thue ?? 0} icon={Bike} color="bg-cyan-500" />
        <StatCard title="Hoàn thành" value={data?.hoan_tat ?? 0} icon={CheckCircle2} color="bg-green-500" />
        <StatCard title="Đã hủy" value={data?.huy ?? 0} icon={Ban} color="bg-red-500" />
        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-100 dark:border-gray-700 flex flex-col justify-between">
          <div className="flex items-center gap-2 mb-1">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${(data?.growth ?? 0) >= 0 ? "bg-green-500" : "bg-red-500"}`}>
              <TrendingUp className="w-4 h-4 text-white" />
            </div>
            <span className="text-xs text-gray-500 dark:text-gray-400">Tăng trưởng</span>
          </div>
          <div className="flex items-end gap-2">
            <span className="text-xl font-bold text-gray-800 dark:text-white">{(data?.growth ?? 0) >= 0 ? "+" : ""}{data?.growth ?? 0}%</span>
            <span className="text-xs text-gray-400 mb-0.5">so kỳ trước</span>
          </div>
        </div>
      </div>

      <ChartCard title="Đơn thuê theo thời gian">
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={trend} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
            <XAxis dataKey="label" tick={{ fontSize: 10 }} />
            <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
            <Tooltip formatter={(v: any) => [v, "Đơn"]} />
            <Bar dataKey="don" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Đơn" />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ChartCard title="Phân bố trạng thái đơn">
          <div className="flex items-center gap-4">
            <ResponsiveContainer width="45%" height={160}>
              <PieChart>
                <Pie data={byStatus} cx="50%" cy="50%" innerRadius={35} outerRadius={58} dataKey="value" paddingAngle={2}>
                  {byStatus.map((_: any, i: number) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <PieLegend data={byStatus} colors={PIE_COLORS} />
          </div>
        </ChartCard>
        {byKhungGio.length > 0 && (
          <ChartCard title="Đơn thuê theo khung giờ">
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={byKhungGio} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
                <XAxis dataKey="khung" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                <Tooltip formatter={(v: any) => [v, "Số đơn"]} />
                <Bar dataKey="so_don" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {byHangXe.length > 0 && (
          <ChartCard title="Đơn thuê theo hãng xe">
            <ResponsiveContainer width="100%" height={Math.max(140, byHangXe.length * 28)}>
              <BarChart data={byHangXe} layout="vertical" margin={{ top: 0, right: 10, left: 5, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
                <XAxis type="number" tick={{ fontSize: 9 }} allowDecimals={false} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={65} />
                <Tooltip formatter={(v: any) => [v, "Số đơn"]} />
                <Bar dataKey="value" fill="#3b82f6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}
        {byLoaiXe.length > 0 && (
          <ChartCard title="Đơn thuê theo loại xe">
            <ResponsiveContainer width="100%" height={Math.max(140, byLoaiXe.length * 28)}>
              <BarChart data={byLoaiXe} layout="vertical" margin={{ top: 0, right: 10, left: 5, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
                <XAxis type="number" tick={{ fontSize: 9 }} allowDecimals={false} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={80} />
                <Tooltip formatter={(v: any) => [v, "Số đơn"]} />
                <Bar dataKey="value" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}
      </div>

      {byKhach.length > 0 && (
        <ChartCard title="Đơn thuê theo khách hàng">
          <ResponsiveContainer width="100%" height={Math.max(140, byKhach.length * 28)}>
            <BarChart data={byKhach} layout="vertical" margin={{ top: 0, right: 10, left: 5, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
              <XAxis type="number" tick={{ fontSize: 9 }} allowDecimals={false} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={80} />
              <Tooltip formatter={(v: any) => [v, "Số đơn"]} />
              <Bar dataKey="value" fill="#ec4899" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      )}

      {(() => {
        const funnel: any[] = data?.funnel || [];
        const byDow: any[] = data?.by_dow || [];
        const maxFunnel = funnel[0]?.value || 1;
        return (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {funnel.length > 0 && (
              <ChartCard title="Phễu chuyển đổi đơn hàng">
                <div className="space-y-2">
                  {funnel.map((f: any, i: number) => {
                    const pct = Math.round((f.value / maxFunnel) * 100);
                    const prev = i > 0 ? funnel[i - 1].value : f.value;
                    const convRate = prev > 0 ? Math.round((f.value / prev) * 100) : 100;
                    const colors = ["bg-blue-500", "bg-indigo-500", "bg-purple-500", "bg-green-500"];
                    return (
                      <div key={f.stage}>
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="font-medium text-gray-700 dark:text-gray-300">{f.label}</span>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-gray-800 dark:text-white">{f.value}</span>
                            {i > 0 && <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${convRate >= 70 ? "bg-green-100 text-green-700" : convRate >= 40 ? "bg-yellow-100 text-yellow-700" : "bg-red-100 text-red-700"}`}>{convRate}%</span>}
                          </div>
                        </div>
                        <div className="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-2.5">
                          <div className={`${colors[i]} h-2.5 rounded-full transition-all`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </ChartCard>
            )}
            {byDow.length > 0 && (
              <ChartCard title="Đặt xe theo ngày trong tuần">
                <ResponsiveContainer width="100%" height={160}>
                  <BarChart data={byDow} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
                    <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 9 }} allowDecimals={false} />
                    <Tooltip formatter={(v: any) => [v, "Số đơn"]} />
                    <Bar dataKey="so_don" radius={[4, 4, 0, 0]}>
                      {byDow.map((_: any, i: number) => (
                        <Cell key={i} fill={i === 0 || i === 6 ? "#8b5cf6" : "#3b82f6"} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>
            )}
          </div>
        );
      })()}

      <div className="flex justify-end">
        <button onClick={() => exportXLSX("don-thue.xlsx", trend.map((r: any) => ({ "Kỳ": r.label, "Tổng đơn": Number(r.don || 0), "Hoàn thành": Number(r.hoan_thanh || 0), "Hủy": Number(r.huy || 0) })), "Đơn thuê")}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400 transition-colors">
          <Download className="w-3.5 h-3.5" />Xuất Excel
        </button>
      </div>
    </div>
  );
}

// ── Tab: Khách hàng ──────────────────────────────────────────────────────────
function TabKhachHang({ data }: { data: any }) {
  const byGioiTinh = (data?.by_gioi_tinh || []).map((x: any) => ({
    name: x.gioi_tinh === "nam" ? "Nam" : x.gioi_tinh === "nu" ? "Nữ" : x.gioi_tinh === "khac" ? "Khác" : "Chưa rõ",
    value: Number(x.value),
  }));
  const byQuocTich = (data?.by_quoc_tich || []).map((x: any) => ({ name: x.quoc_tich || "Khác", value: Number(x.value) }));
  const byPhanKhuc = (data?.by_phan_khuc || []).map((x: any) => ({ name: x.phan_khuc, value: Number(x.value) }));
  const revByKhach = (data?.rev_by_khach || []).map((x: any) => ({ name: x.ten || "Ẩn danh", value: Number(x.doanh_thu) }));
  const donByKhach = (data?.don_by_khach || []).map((x: any) => ({ name: x.ten || "Ẩn danh", value: Number(x.so_don) }));
  const list: any[] = data?.list || [];
  const trend = data?.trend || [];
  const retentionTrend = data?.retention_trend || [];
  const tyLe = data?.ty_le_quay_lai ?? 0;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard title="Tổng khách hàng" value={data?.tong ?? 0} icon={Users} color="bg-blue-500" />
        <StatCard title="Đã thuê xe" value={data?.co_don ?? 0} sub="Trong kỳ" icon={Bike} color="bg-green-500" />
        <StatCard title="Khách mới" value={data?.khach_moi ?? 0} sub="1 đơn trong kỳ" icon={UserPlus} color="bg-cyan-500" />
        <StatCard title="Khách quay lại" value={data?.khach_quay_lai ?? 0} sub="≥2 đơn trong kỳ" icon={RotateCcw} color="bg-purple-500" />
        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-100 dark:border-gray-700 flex flex-col justify-between">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-8 h-8 rounded-lg bg-pink-500 flex items-center justify-center">
              <Activity className="w-4 h-4 text-white" />
            </div>
            <span className="text-xs text-gray-500 dark:text-gray-400">Tỷ lệ quay lại</span>
          </div>
          <span className="text-xl font-bold text-gray-800 dark:text-white">{tyLe}%</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {byGioiTinh.length > 0 && (
          <ChartCard title="Phân bố giới tính">
            <div className="flex items-center gap-4">
              <ResponsiveContainer width="44%" height={140}>
                <PieChart>
                  <Pie data={byGioiTinh} cx="50%" cy="50%" innerRadius={30} outerRadius={52} dataKey="value" paddingAngle={3}>
                    {byGioiTinh.map((_: any, i: number) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <PieLegend data={byGioiTinh} colors={PIE_COLORS} />
            </div>
          </ChartCard>
        )}
        {byPhanKhuc.length > 0 && (
          <ChartCard title="Khách hàng theo phân khúc">
            <div className="flex items-center gap-4">
              <ResponsiveContainer width="44%" height={140}>
                <PieChart>
                  <Pie data={byPhanKhuc} cx="50%" cy="50%" innerRadius={30} outerRadius={52} dataKey="value" paddingAngle={3}>
                    {byPhanKhuc.map((_: any, i: number) => <Cell key={i} fill={["#f59e0b","#3b82f6","#6b7280"][i % 3]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <PieLegend data={byPhanKhuc} colors={["#f59e0b","#3b82f6","#6b7280"]} />
            </div>
          </ChartCard>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {donByKhach.length > 0 && (
          <ChartCard title="Số đơn theo khách hàng">
            <ResponsiveContainer width="100%" height={Math.max(140, donByKhach.length * 28)}>
              <BarChart data={donByKhach} layout="vertical" margin={{ top: 0, right: 10, left: 5, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
                <XAxis type="number" tick={{ fontSize: 9 }} allowDecimals={false} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 9 }} width={80} />
                <Tooltip formatter={(v: any) => [v, "Số đơn"]} />
                <Bar dataKey="value" fill="#3b82f6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}
        {revByKhach.length > 0 && (
          <ChartCard title="Giá trị theo khách hàng (doanh thu)">
            <ResponsiveContainer width="100%" height={Math.max(140, revByKhach.length * 28)}>
              <BarChart data={revByKhach} layout="vertical" margin={{ top: 0, right: 10, left: 5, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
                <XAxis type="number" tick={{ fontSize: 9 }} tickFormatter={v => fmt(v)} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 9 }} width={80} />
                <Tooltip formatter={(v: any) => [fmtCurrency(v), "Doanh thu"]} />
                <Bar dataKey="value" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}
      </div>

      {byQuocTich.length > 0 && (
        <ChartCard title="Khách theo quốc tịch">
          <ResponsiveContainer width="100%" height={Math.max(140, byQuocTich.length * 28)}>
            <BarChart data={byQuocTich} layout="vertical" margin={{ top: 0, right: 10, left: 5, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
              <XAxis type="number" tick={{ fontSize: 9 }} allowDecimals={false} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 9 }} width={65} />
              <Tooltip />
              <Bar dataKey="value" fill="#06b6d4" radius={[0, 4, 4, 0]} name="Khách" />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      )}

      {retentionTrend.length > 0 && (
        <ChartCard title="Xu hướng Khách mới vs Quay lại (6 tháng)">
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={retentionTrend} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
              <XAxis dataKey="thang" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 9 }} allowDecimals={false} />
              <Tooltip />
              <Legend formatter={(v: string) => v === "moi" ? "Khách mới" : "Quay lại"} />
              <Bar dataKey="moi" name="moi" stackId="a" fill="#3b82f6" radius={[0, 0, 0, 0]} />
              <Bar dataKey="quay_lai" name="quay_lai" stackId="a" fill="#22c55e" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      )}

      {list.length > 0 && (
        <ChartCard title="Danh sách khách hàng">
          <div className="overflow-x-auto max-h-72 overflow-y-auto">
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-white dark:bg-gray-800">
                <tr className="border-b dark:border-gray-700">
                  {["Tên", "Số đơn", "Tổng chi tiêu", "Lần thuê gần nhất", "Loại khách"].map(h => (
                    <th key={h} className="text-left py-2 px-2 font-semibold text-gray-500 dark:text-gray-400">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {list.map((k: any, i: number) => (
                  <tr key={i} className="border-b dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700/30">
                    <td className="py-2 px-2 font-medium text-gray-800 dark:text-gray-200">{k.ten}</td>
                    <td className="py-2 px-2 text-center font-semibold text-blue-600">{k.so_don}</td>
                    <td className="py-2 px-2 text-green-600 font-semibold">{fmtCurrency(k.tong_chi)}</td>
                    <td className="py-2 px-2 text-gray-500">{k.lan_cuoi ? fmtDate(k.lan_cuoi) : "—"}</td>
                    <td className="py-2 px-2">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${k.loai_khach === "VIP" ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400" : k.loai_khach === "Thường xuyên" ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" : "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400"}`}>
                        {k.loai_khach}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex justify-end mt-3">
            <button onClick={() => exportXLSX("khach-hang.xlsx", list.map((k: any) => ({ "Tên khách hàng": k.ten, "Số điện thoại": k.sdt || "—", "Số đơn thuê": Number(k.so_don || 0), "Tổng chi tiêu (đ)": Number(k.tong_chi || 0), "Lần thuê cuối": k.lan_cuoi || "—", "Phân loại": k.loai_khach || "—" })), "Khách hàng")}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400 transition-colors">
              <Download className="w-3.5 h-3.5" />Xuất Excel
            </button>
          </div>
        </ChartCard>
      )}
    </div>
  );
}

// ── Tab: Xe ──────────────────────────────────────────────────────────────────
function TabXe({ data }: { data: any }) {
  const byStatus = (data?.by_status || []).map((x: any) => ({ name: XE_STATUS_LBL[x.trang_thai] || x.trang_thai, value: x.value }));
  const byLoai = (data?.by_loai || []).map((x: any) => ({ name: XE_LOAI_LBL[x.loai_xe] || x.loai_xe, value: x.value }));
  const byHang = (data?.by_hang || []).map((x: any) => ({ name: x.hang_xe || "Khác", value: Number(x.value) }));
  const giaByLoai = (data?.gia_by_loai || []).map((x: any) => ({ name: XE_LOAI_LBL[x.loai_xe] || x.loai_xe || "Khác", avg: Math.round(Number(x.avg)), min: Number(x.min), max: Number(x.max) }));
  const utilization: any[] = data?.utilization || [];
  const xeItThue: any[] = data?.xe_it_thue || [];

  const dongCount = byStatus.find((s: any) => s.name === "Sẵn sàng")?.value || 0;
  const thueMachineCount = byStatus.find((s: any) => s.name === "Đang thuê")?.value || 0;
  const baoTriCount = byStatus.find((s: any) => s.name === "Bảo trì")?.value || 0;
  const totalXe = byStatus.reduce((s: number, x: any) => s + x.value, 0);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Tổng số xe" value={totalXe || 0} icon={Bike} color="bg-blue-500" />
        <StatCard title="Đang thuê" value={thueMachineCount} icon={Activity} color="bg-green-500" />
        <StatCard title="Đang bảo trì" value={baoTriCount} icon={Wrench} color="bg-orange-500" />
        <StatCard title="Đang trống" value={dongCount} sub="Sẵn sàng" icon={CheckCircle2} color="bg-cyan-500" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ChartCard title="Phân bố trạng thái xe">
          <div className="flex items-center gap-4">
            <ResponsiveContainer width="45%" height={160}>
              <PieChart>
                <Pie data={byStatus} cx="50%" cy="50%" innerRadius={35} outerRadius={58} dataKey="value" paddingAngle={2}>
                  {byStatus.map((_: any, i: number) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <PieLegend data={byStatus} colors={PIE_COLORS} />
          </div>
        </ChartCard>
        <ChartCard title="Phân bố loại xe">
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={byLoai} layout="vertical" margin={{ top: 0, right: 10, left: 10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
              <XAxis type="number" tick={{ fontSize: 10 }} allowDecimals={false} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={70} />
              <Tooltip />
              <Bar dataKey="value" fill="#8b5cf6" radius={[0, 4, 4, 0]} name="Số xe" />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {utilization.length > 0 && (
        <ChartCard title="Tỷ lệ sử dụng theo xe (%)">
          <ResponsiveContainer width="100%" height={Math.max(160, utilization.length * 28)}>
            <BarChart data={utilization} layout="vertical" margin={{ top: 0, right: 40, left: 5, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
              <XAxis type="number" tick={{ fontSize: 9 }} domain={[0, 100]} tickFormatter={v => `${v}%`} />
              <YAxis type="category" dataKey="ten_xe" tick={{ fontSize: 9 }} width={100} />
              <Tooltip formatter={(v: any) => [`${v}%`, "Tỷ lệ sử dụng"]} />
              <Bar dataKey="ty_le" radius={[0, 4, 4, 0]}>
                {utilization.map((x: any, i: number) => {
                  const c = x.ty_le >= 70 ? "#22c55e" : x.ty_le >= 40 ? "#f59e0b" : "#ef4444";
                  return <Cell key={i} fill={c} />;
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      )}

      {(byHang.length > 0 || giaByLoai.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {byHang.length > 0 && (
            <ChartCard title="Xe theo hãng">
              <ResponsiveContainer width="100%" height={Math.max(140, byHang.length * 28)}>
                <BarChart data={byHang} layout="vertical" margin={{ top: 0, right: 10, left: 5, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
                  <XAxis type="number" tick={{ fontSize: 9 }} allowDecimals={false} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 9 }} width={60} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#f59e0b" radius={[0, 4, 4, 0]} name="Số xe" />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
          )}
          {giaByLoai.length > 0 && (
            <ChartCard title="Giá thuê TB theo loại (VND/ngày)">
              <ResponsiveContainer width="100%" height={Math.max(140, giaByLoai.length * 40)}>
                <BarChart data={giaByLoai} margin={{ top: 0, right: 0, left: -5, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
                  <XAxis dataKey="name" tick={{ fontSize: 9 }} />
                  <YAxis tick={{ fontSize: 9 }} tickFormatter={v => fmt(v)} />
                  <Tooltip formatter={(v: any) => [fmtCurrency(v), "Giá TB/ngày"]} />
                  <Bar dataKey="avg" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
          )}
        </div>
      )}

      {xeItThue.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-900/10 rounded-xl p-4 border border-amber-200 dark:border-amber-700/40">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <h3 className="text-sm font-semibold text-amber-800 dark:text-amber-300">Xe chưa được thuê trong kỳ</h3>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-2">
            {xeItThue.map((x: any, i: number) => (
              <div key={i} className="flex items-center gap-2 p-2 bg-white dark:bg-gray-800 rounded-lg border border-amber-200 dark:border-amber-700/30">
                <Bike className="w-4 h-4 text-amber-500 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-gray-800 dark:text-gray-200 truncate">{x.ten_xe}</p>
                  <p className="text-xs text-gray-400 font-mono">{x.bien_so}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Tab: Bảo trì ─────────────────────────────────────────────────────────────
function TabBaoTri({ data }: { data: any }) {
  const byStatus = (data?.by_status || []).map((x: any) => ({ name: BAOTRI_STATUS_LBL[x.trang_thai] || x.trang_thai, value: x.value }));
  const byLoai = (data?.by_loai || []).map((x: any) => ({ name: BAOTRI_LOAI_LBL[x.loai] || x.loai, value: x.value }));
  const byLoaiXe = (data?.by_loai_xe || []).map((x: any) => ({ name: XE_LOAI_LBL[x.loai_xe] || x.loai_xe || "Khác", so_lan: Number(x.so_lan), chi_phi: Number(x.chi_phi) }));
  const chiPhiPerXe = (data?.chi_phi_per_xe || []).map((x: any) => ({ name: x.ten_xe || x.bien_so, value: Number(x.chi_phi) }));
  const tanSuatPerXe = (data?.tan_suat_per_xe || []).map((x: any) => ({ name: x.ten_xe || x.bien_so, value: Number(x.so_lan) }));
  const trend = data?.trend || [];
  const chiPhiByLoai = (data?.by_loai || []).filter((x: any) => Number(x.chi_phi) > 0).map((x: any) => ({ name: BAOTRI_LOAI_LBL[x.loai] || x.loai || "Khác", value: Number(x.chi_phi) }));

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Tổng yêu cầu BT" value={data?.tong ?? 0} icon={Wrench} color="bg-orange-500" />
        <StatCard title="Chờ xử lý" value={data?.cho_xu_ly ?? 0} sub="Chưa hoàn thành" icon={Clock} color="bg-yellow-500" />
        <StatCard title="Đã hoàn thành" value={data?.hoan_thanh ?? 0} icon={CheckCircle2} color="bg-green-500" />
        <StatCard title="Tổng chi phí" value={fmtCurrency(data?.tong_chi_phi ?? 0)} icon={DollarSign} color="bg-red-500" />
      </div>

      <ChartCard title="Lịch sử bảo trì & chi phí">
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={trend} margin={{ top: 0, right: 0, left: -10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
            <XAxis dataKey="label" tick={{ fontSize: 10 }} />
            <YAxis yAxisId="left" tick={{ fontSize: 10 }} allowDecimals={false} />
            <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10 }} tickFormatter={v => fmt(v)} />
            <Tooltip formatter={(v: any, name: string) => [name === "chi_phi" ? fmtCurrency(v) : v, name === "chi_phi" ? "Chi phí" : "Số lần"]} />
            <Bar yAxisId="left" dataKey="so_lan" fill="#f97316" radius={[3, 3, 0, 0]} name="so_lan" />
            <Bar yAxisId="right" dataKey="chi_phi" fill="#8b5cf6" radius={[3, 3, 0, 0]} name="chi_phi" />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ChartCard title="Bảo trì theo loại xe">
          <ResponsiveContainer width="100%" height={Math.max(140, byLoaiXe.length * 32)}>
            <BarChart data={byLoaiXe} layout="vertical" margin={{ top: 0, right: 10, left: 10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
              <XAxis type="number" tick={{ fontSize: 9 }} allowDecimals={false} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={70} />
              <Tooltip />
              <Bar dataKey="so_lan" fill="#f97316" radius={[0, 4, 4, 0]} name="Số lần" />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Loại bảo trì">
          <div className="grid grid-cols-1 gap-5">
            <ResponsiveContainer width="100%" height={120}>
              <BarChart data={byLoai} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="value" fill="#f97316" radius={[4, 4, 0, 0]} name="Số lần" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {chiPhiPerXe.length > 0 && (
          <ChartCard title="Chi phí bảo trì theo xe">
            <ResponsiveContainer width="100%" height={Math.max(140, chiPhiPerXe.length * 28)}>
              <BarChart data={chiPhiPerXe} layout="vertical" margin={{ top: 0, right: 10, left: 5, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
                <XAxis type="number" tick={{ fontSize: 9 }} tickFormatter={v => fmt(v)} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 9 }} width={90} />
                <Tooltip formatter={(v: any) => [fmtCurrency(v), "Chi phí"]} />
                <Bar dataKey="value" fill="#ef4444" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}
        {tanSuatPerXe.length > 0 && (
          <ChartCard title="Tần suất bảo trì theo xe">
            <ResponsiveContainer width="100%" height={Math.max(140, tanSuatPerXe.length * 28)}>
              <BarChart data={tanSuatPerXe} layout="vertical" margin={{ top: 0, right: 10, left: 5, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
                <XAxis type="number" tick={{ fontSize: 9 }} allowDecimals={false} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 9 }} width={90} />
                <Tooltip formatter={(v: any) => [v, "Số lần BT"]} />
                <Bar dataKey="value" fill="#f97316" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}
      </div>

      {(tanSuatPerXe.length > 0 || chiPhiPerXe.length > 0) && (
        <div className="bg-orange-50 dark:bg-orange-900/10 rounded-xl p-4 border border-orange-200 dark:border-orange-700/40">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle className="w-4 h-4 text-orange-600 dark:text-orange-400" />
            <h3 className="text-sm font-semibold text-orange-800 dark:text-orange-300">Xe cần chú ý</h3>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {tanSuatPerXe[0] && (
              <div className="p-3 bg-white dark:bg-gray-800 rounded-lg border border-orange-200 dark:border-orange-700/30">
                <p className="text-xs text-gray-500 mb-1">Bảo trì nhiều nhất</p>
                <p className="text-sm font-semibold text-gray-800 dark:text-white">{tanSuatPerXe[0].name}</p>
                <p className="text-xs text-orange-600 font-medium">{tanSuatPerXe[0].value} lần bảo trì</p>
              </div>
            )}
            {chiPhiPerXe[0] && (
              <div className="p-3 bg-white dark:bg-gray-800 rounded-lg border border-orange-200 dark:border-orange-700/30">
                <p className="text-xs text-gray-500 mb-1">Chi phí cao nhất</p>
                <p className="text-sm font-semibold text-gray-800 dark:text-white">{chiPhiPerXe[0].name}</p>
                <p className="text-xs text-red-600 font-medium">{fmtCurrency(chiPhiPerXe[0].value)}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Tab: Vận hành ────────────────────────────────────────────────────────────
function TabVanHanh({ data }: { data: any }) {
  const avgDuration = (data?.avg_duration_by_loai || []).map((x: any) => ({
    name: XE_LOAI_LBL[x.loai_xe] || x.loai_xe || "Khác",
    avg_days: Number(x.avg_days),
    so_luot: Number(x.so_luot),
  }));
  const monthly12m = data?.monthly_12m || [];
  const byDow = data?.by_dow || [];
  const heatmap = data?.heatmap || [];
  const weekdayCount = data?.weekday_count ?? 0;
  const weekendCount = data?.weekend_count ?? 0;
  const totalDow = weekdayCount + weekendCount;
  const weekendPct = totalDow > 0 ? Math.round((weekendCount / totalDow) * 100) : 0;
  const weekdayPct = totalDow > 0 ? Math.round((weekdayCount / totalDow) * 100) : 0;
  const maxDon = Math.max(1, ...heatmap.map((h: any) => h.don));

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Ngày thường" value={weekdayCount} sub={`${weekdayPct}% tổng đơn`} icon={Calendar} color="bg-blue-500" />
        <StatCard title="Cuối tuần" value={weekendCount} sub={`${weekendPct}% tổng đơn`} icon={Star} color="bg-purple-500" />
        <StatCard title="Tổng đơn 12 tháng" value={monthly12m.reduce((s: number, m: any) => s + m.don, 0)} sub="12 tháng qua" icon={ClipboardList} color="bg-green-500" />
        <StatCard title="Doanh thu 12 tháng" value={fmtCurrency(monthly12m.reduce((s: number, m: any) => s + m.doanh_thu, 0))} sub="12 tháng qua" icon={DollarSign} color="bg-orange-500" />
      </div>

      <ChartCard title="Xu hướng 12 tháng — Đơn thuê & Doanh thu">
        <ResponsiveContainer width="100%" height={220}>
          <ComposedChart data={monthly12m} margin={{ top: 0, right: 0, left: -10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
            <XAxis dataKey="thang" tick={{ fontSize: 9 }} />
            <YAxis yAxisId="left" tick={{ fontSize: 9 }} allowDecimals={false} />
            <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 9 }} tickFormatter={v => fmt(v)} />
            <Tooltip formatter={(v: any, name: string) => [name === "doanh_thu" ? fmtCurrency(v) : v, name === "doanh_thu" ? "Doanh thu" : "Số đơn"]} />
            <Legend formatter={(v: string) => v === "doanh_thu" ? "Doanh thu" : "Số đơn"} />
            <Bar yAxisId="left" dataKey="don" fill="#3b82f6" radius={[3, 3, 0, 0]} name="don" />
            <Line yAxisId="right" type="monotone" dataKey="doanh_thu" stroke="#22c55e" strokeWidth={2} dot={false} name="doanh_thu" />
          </ComposedChart>
        </ResponsiveContainer>
      </ChartCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ChartCard title="Phân bố đơn thuê theo thứ trong tuần">
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={byDow} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
              <Tooltip formatter={(v: any) => [v, "Số đơn"]} />
              <Bar dataKey="so_don" radius={[4, 4, 0, 0]}>
                {byDow.map((_: any, i: number) => (
                  <Cell key={i} fill={i === 0 || i === 6 ? "#8b5cf6" : "#3b82f6"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div className="flex gap-3 mt-2 text-xs text-gray-500 dark:text-gray-400 justify-center">
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-purple-500 inline-block" /> Cuối tuần</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-blue-500 inline-block" /> Ngày thường</span>
          </div>
        </ChartCard>

        {avgDuration.length > 0 && (
          <ChartCard title="Thời gian thuê TB theo loại xe (ngày)">
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={avgDuration} margin={{ top: 0, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} tickFormatter={v => `${v}n`} />
                <Tooltip formatter={(v: any, name: string) => [name === "avg_days" ? `${v} ngày` : v, name === "avg_days" ? "Thời gian TB" : "Số lượt"]} />
                <Bar dataKey="avg_days" fill="#f97316" radius={[4, 4, 0, 0]} name="avg_days" />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}
      </div>

      {heatmap.length > 0 && (
        <ChartCard title="Heatmap đơn thuê theo ngày">
          <div className="flex flex-wrap gap-1">
            {heatmap.map((h: any, i: number) => {
              const intensity = Math.round((h.don / maxDon) * 4);
              const colors = ["bg-gray-100 dark:bg-gray-700", "bg-blue-100 dark:bg-blue-900/30", "bg-blue-300 dark:bg-blue-800/50", "bg-blue-500", "bg-blue-700"];
              return (
                <div key={i} title={`${h.label}: ${h.don} đơn`}
                  className={`w-6 h-6 rounded ${colors[intensity]} flex items-center justify-center cursor-default`}>
                  {h.don > 0 && <span className={`text-[8px] font-bold ${intensity >= 3 ? "text-white" : "text-blue-800 dark:text-blue-300"}`}>{h.don}</span>}
                </div>
              );
            })}
          </div>
          <div className="flex items-center gap-2 mt-3 text-xs text-gray-500 dark:text-gray-400">
            <span>Ít</span>
            {["bg-gray-100 dark:bg-gray-700", "bg-blue-100 dark:bg-blue-900/30", "bg-blue-300 dark:bg-blue-800/50", "bg-blue-500", "bg-blue-700"].map((c, i) => (
              <div key={i} className={`w-4 h-4 rounded ${c}`} />
            ))}
            <span>Nhiều</span>
          </div>
        </ChartCard>
      )}
    </div>
  );
}

// ── Tab: Công việc ───────────────────────────────────────────────────────────
function TabCongViec({ data }: { data: any }) {
  const byStatus = (data?.by_status || []).map((x: any) => ({ name: CONGVIEC_STATUS_LBL[x.trang_thai] || x.trang_thai, value: x.value }));
  const byLoai = (data?.by_loai || []).map((x: any) => ({ name: CONGVIEC_LOAI_LBL[x.loai] || x.loai, value: x.value }));
  const trend = data?.trend || [];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard title="Tổng công việc" value={data?.tong ?? 0} icon={ClipboardList} color="bg-cyan-500" />
        <StatCard title="Hoàn thành" value={data?.hoan_thanh ?? 0} icon={CheckCircle2} color="bg-green-500" />
        <StatCard title="Đang làm" value={data?.dang_lam ?? 0} icon={Activity} color="bg-blue-500" />
        <StatCard title="Quá hạn" value={data?.qua_han ?? 0} icon={AlertCircle} color="bg-red-500" />
        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-100 dark:border-gray-700 flex flex-col justify-between">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-8 h-8 rounded-lg bg-purple-500 flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-white" />
            </div>
            <span className="text-xs text-gray-500 dark:text-gray-400">Tỷ lệ HT</span>
          </div>
          <span className="text-xl font-bold text-gray-800 dark:text-white">{data?.ty_le_hoan_thanh ?? 0}%</span>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ChartCard title="Trạng thái công việc">
          <div className="flex items-center gap-4">
            <ResponsiveContainer width="45%" height={160}>
              <PieChart>
                <Pie data={byStatus} cx="50%" cy="50%" innerRadius={35} outerRadius={58} dataKey="value" paddingAngle={2}>
                  {byStatus.map((_: any, i: number) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <PieLegend data={byStatus} colors={PIE_COLORS} />
          </div>
        </ChartCard>
        <ChartCard title="Loại công việc">
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={byLoai} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="value" fill="#06b6d4" radius={[4, 4, 0, 0]} name="Số việc" />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
      <ChartCard title="Công việc theo thời gian">
        <ResponsiveContainer width="100%" height={180}>
          <LineChart data={trend} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
            <XAxis dataKey="label" tick={{ fontSize: 10 }} />
            <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
            <Tooltip formatter={(v: any) => [v, "Công việc"]} />
            <Line type="monotone" dataKey="so_viec" stroke="#06b6d4" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}

// ── Tab: Ticket ──────────────────────────────────────────────────────────────
function TabTicket({ data }: { data: any }) {
  const byStatus = (data?.by_status || []).map((x: any) => ({ name: TICKET_STATUS_LBL[x.trang_thai] || x.trang_thai, value: x.value }));
  const byPriority = (data?.by_priority || []).map((x: any) => ({ name: PRIORITY_LBL[x.do_uu_tien] || x.do_uu_tien, value: x.value, color: PRIORITY_COLOR[x.do_uu_tien] || "#6b7280" }));
  const trend = data?.trend || [];
  const avgHours = data?.avg_response_hours ?? 0;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard title="Tổng ticket" value={data?.tong ?? 0} icon={MessageSquare} color="bg-pink-500" />
        <StatCard title="Đang mở" value={data?.dang_mo ?? 0} sub="Chưa xử lý" icon={AlertCircle} color="bg-orange-500" />
        <StatCard title="Đã đóng" value={data?.da_dong ?? 0} icon={CheckCircle2} color="bg-green-500" />
        <StatCard title="Khẩn cấp" value={data?.khan_cap ?? 0} sub="Cần xử lý ngay" icon={Zap} color="bg-red-500" />
        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-100 dark:border-gray-700 flex flex-col justify-between">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-8 h-8 rounded-lg bg-indigo-500 flex items-center justify-center">
              <Clock className="w-4 h-4 text-white" />
            </div>
            <span className="text-xs text-gray-500 dark:text-gray-400">TG phản hồi TB</span>
          </div>
          <span className="text-xl font-bold text-gray-800 dark:text-white">{avgHours.toFixed(1)}h</span>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ChartCard title="Trạng thái ticket">
          <div className="flex items-center gap-4">
            <ResponsiveContainer width="45%" height={160}>
              <PieChart>
                <Pie data={byStatus} cx="50%" cy="50%" innerRadius={35} outerRadius={58} dataKey="value" paddingAngle={2}>
                  {byStatus.map((_: any, i: number) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <PieLegend data={byStatus} colors={PIE_COLORS} />
          </div>
        </ChartCard>
        <ChartCard title="Độ ưu tiên">
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={byPriority} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="value" radius={[4, 4, 0, 0]} name="Số ticket">
                {byPriority.map((x: any, i: number) => <Cell key={i} fill={x.color} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
      <ChartCard title="Ticket theo thời gian">
        <ResponsiveContainer width="100%" height={180}>
          <LineChart data={trend} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
            <XAxis dataKey="label" tick={{ fontSize: 10 }} />
            <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
            <Tooltip formatter={(v: any) => [v, "Ticket"]} />
            <Line type="monotone" dataKey="ticket" stroke="#ec4899" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}

// ── Tab: Khuyến mãi ──────────────────────────────────────────────────────────
function TabKhuyenMai({ data }: { data: any }) {
  const byMa = (data?.by_ma || []).map((x: any) => ({ name: x.ten || "Mã khác", value: Number(x.so_don) }));
  const list: any[] = data?.list || [];
  const now = new Date();

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard title="Đang áp dụng" value={data?.dang_ap_dung ?? 0} icon={Tag} color="bg-green-500" />
        <StatCard title="Sắp diễn ra" value={data?.sap_dien_ra ?? 0} icon={Calendar} color="bg-blue-500" />
        <StatCard title="Hết hạn" value={data?.het_han ?? 0} icon={X} color="bg-gray-400" />
        <StatCard title="Tổng mã" value={data?.tong ?? 0} icon={Database} color="bg-purple-500" />
        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-100 dark:border-gray-700 flex flex-col justify-between">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-8 h-8 rounded-lg bg-pink-500 flex items-center justify-center">
              <Activity className="w-4 h-4 text-white" />
            </div>
            <span className="text-xs text-gray-500 dark:text-gray-400">Tỷ lệ sử dụng</span>
          </div>
          <div>
            <span className="text-xl font-bold text-gray-800 dark:text-white">{data?.ty_le_su_dung ?? 0}%</span>
            <p className="text-xs text-gray-400">{data?.don_co_ma ?? 0}/{data?.tong_don ?? 0} đơn có mã</p>
          </div>
        </div>
      </div>

      {byMa.length > 0 && (
        <ChartCard title="Mã được áp dụng nhiều nhất">
          <ResponsiveContainer width="100%" height={Math.max(140, byMa.length * 32)}>
            <BarChart data={byMa} layout="vertical" margin={{ top: 0, right: 10, left: 5, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
              <XAxis type="number" tick={{ fontSize: 9 }} allowDecimals={false} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={120} />
              <Tooltip formatter={(v: any) => [v, "Số đơn áp dụng"]} />
              <Bar dataKey="value" fill="#ec4899" radius={[0, 4, 4, 0]}>
                {byMa.map((_: any, i: number) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          {byMa[0] && (
            <div className="mt-3 p-3 bg-pink-50 dark:bg-pink-900/10 rounded-lg border border-pink-200 dark:border-pink-700/30">
              <p className="text-xs text-pink-600 dark:text-pink-400 font-semibold">🏆 Mã được dùng nhiều nhất: <span className="font-bold">{byMa[0].name}</span> ({byMa[0].value} đơn)</p>
            </div>
          )}
        </ChartCard>
      )}

      <ChartCard title="Danh sách mã khuyến mãi">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b dark:border-gray-700">
                {["Tên mã", "Giá trị", "Từ ngày", "Đến ngày", "Trạng thái"].map(h => (
                  <th key={h} className="text-left py-2 px-3 text-xs font-semibold text-gray-500 dark:text-gray-400">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {list.length === 0 && <tr><td colSpan={5} className="text-center py-6 text-gray-400 text-xs">Chưa có mã nào</td></tr>}
              {list.map((k, i) => {
                const start = k.ngay_ap_dung ? new Date(k.ngay_ap_dung) : null;
                const end = k.ngay_ket_thuc ? new Date(k.ngay_ket_thuc) : null;
                const isActive = start && end && start <= now && end >= now;
                const isExpired = end && end < now;
                return (
                  <tr key={i} className="border-b dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700/30">
                    <td className="py-2 px-3 font-mono font-semibold text-primary text-xs">{k.ten_ma}</td>
                    <td className="py-2 px-3 text-xs">{fmtCurrency(k.gia_tri)}</td>
                    <td className="py-2 px-3 text-xs text-gray-500">{start ? fmtDate(start) : "—"}</td>
                    <td className="py-2 px-3 text-xs text-gray-500">{end ? fmtDate(end) : "—"}</td>
                    <td className="py-2 px-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${isExpired ? "bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400" : isActive ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" : "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"}`}>
                        {isExpired ? "Hết hạn" : isActive ? "Đang chạy" : "Sắp tới"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </ChartCard>
    </div>
  );
}

// ── Tab: Đánh giá ────────────────────────────────────────────────────────────
function TabDanhGia({ data }: { data: any }) {
  const byStar = data?.by_star || [1, 2, 3, 4, 5].map((s: number) => ({ so_sao: s, value: 0 }));
  const trend = data?.trend || [];
  const recent: any[] = data?.recent || [];
  const avgByXe = (data?.avg_by_xe || []).map((x: any) => ({ name: x.ten_xe || "Khác", value: Number(x.avg_sao) }));
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-4">
        <StatCard title="Đánh giá TB" value={`${data?.avg_sao ?? 0} ★`} sub="Toàn thời gian" icon={Star} color="bg-yellow-500" />
        <StatCard title="Tổng đánh giá" value={data?.tong ?? 0} sub="Tất cả" icon={MessageSquare} color="bg-blue-500" />
        <StatCard title="Đã phản hồi" value={data?.co_phan_hoi ?? 0} sub={`${data?.tong ? Math.round((data.co_phan_hoi / data.tong) * 100) : 0}%`} icon={Send} color="bg-green-500" />
      </div>
      <div className="grid grid-cols-2 gap-5">
        <ChartCard title="Phân bố số sao">
          <div className="space-y-2">
            {[5, 4, 3, 2, 1].map(s => {
              const row = byStar.find((b: any) => b.so_sao === s) || { value: 0 };
              const pct = data?.tong ? Math.round((row.value / data.tong) * 100) : 0;
              return (
                <div key={s} className="flex items-center gap-2 text-xs">
                  <span className="w-8 text-right text-gray-500">{s}★</span>
                  <div className="flex-1 h-4 bg-gray-100 dark:bg-gray-700 rounded overflow-hidden">
                    <div className="h-full bg-yellow-400 rounded transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="w-8 text-gray-600 dark:text-gray-400">{row.value}</span>
                </div>
              );
            })}
          </div>
        </ChartCard>
        <ChartCard title="Đánh giá theo thời gian">
          <ResponsiveContainer width="100%" height={160}>
            <LineChart data={trend} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
              <XAxis dataKey="label" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
              <Tooltip formatter={(v: any) => [v, "Đánh giá"]} />
              <Line type="monotone" dataKey="danh_gia" stroke="#eab308" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
      {avgByXe.length > 0 && (
        <ChartCard title="Đánh giá TB theo từng xe">
          <ResponsiveContainer width="100%" height={Math.max(160, avgByXe.length * 28)}>
            <BarChart data={avgByXe} layout="vertical" margin={{ top: 0, right: 30, left: 5, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
              <XAxis type="number" tick={{ fontSize: 9 }} domain={[0, 5]} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 9 }} width={100} />
              <Tooltip formatter={(v: any) => [`${Number(v).toFixed(1)} ★`, "Đánh giá TB"]} />
              <Bar dataKey="value" fill="#eab308" radius={[0, 4, 4, 0]}>
                {avgByXe.map((_: any, i: number) => {
                  const v = avgByXe[i].value;
                  const color = v >= 4.5 ? "#22c55e" : v >= 3.5 ? "#eab308" : v >= 2.5 ? "#f97316" : "#ef4444";
                  return <Cell key={i} fill={color} />;
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      )}
      <ChartCard title="Đánh giá gần đây">
        <div className="space-y-3">
          {recent.length === 0 && <p className="text-sm text-gray-400 text-center py-4">Chưa có đánh giá</p>}
          {recent.map((r: any, i: number) => (
            <div key={i} className="flex gap-3 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-medium text-gray-800 dark:text-gray-200">{r.ten_khach || "—"}</span>
                  <span className="text-xs text-yellow-500">{"★".repeat(r.so_sao)}{"☆".repeat(5 - r.so_sao)}</span>
                </div>
                {r.noi_dung && <p className="text-xs text-gray-600 dark:text-gray-400 truncate">{r.noi_dung}</p>}
              </div>
              <span className="text-xs text-gray-400 flex-shrink-0">{r.thoi_gian_tao ? new Date(r.thoi_gian_tao).toLocaleDateString("vi-VN") : "—"}</span>
            </div>
          ))}
        </div>
      </ChartCard>
    </div>
  );
}

// ── Main BaoCaoPanel ──────────────────────────────────────────────────────────
export function BaoCaoPanel() {
  const [activeTab, setActiveTab] = useState("tongquan");
  const [filter, setFilter] = useState<FilterState>(defaultFilter);
  const { data: stats } = useFetch<any>(`${API}/dashboard/stats`);

  const startISO = filter.start.toISOString().slice(0, 10);
  const endISO = filter.end.toISOString().slice(0, 10);
  const reportUrl = `${API}/dashboard/report?tab=${activeTab}&start=${startISO}&end=${endISO}&topN=${filter.topN}`;
  const { data: reportData, loading } = useFetch<any>(reportUrl, [activeTab, startISO, endISO, filter.topN]);

  const handleExport = () => {
    if (!reportData) { alert("Chưa có dữ liệu để xuất"); return; }
    const fname = `${activeTab}-${startISO}-${endISO}.xlsx`;
    const sheetNames: Record<string, string> = {
      tongquan: "Tổng quan", doanhthu: "Doanh thu", donthue: "Đơn thuê",
      khachhang: "Khách hàng", xe: "Xe", baotri: "Bảo trì",
      congviec: "Công việc", ticket: "Ticket", khuyenmai: "Khuyến mãi", danhgia: "Đánh giá",
    };
    const sheetName = sheetNames[activeTab] || activeTab;

    let rows: Record<string, any>[] = [];

    switch (activeTab) {
      case "tongquan":
        rows = (reportData.trend || []).map((r: any) => ({
          "Kỳ": r.label,
          "Doanh thu (đ)": Number(r.doanh_thu || 0),
          "Số đơn thuê": Number(r.don || 0),
        }));
        break;
      case "doanhthu":
        rows = (reportData.transactions?.length ? reportData.transactions : reportData.trend || []).map((t: any) =>
          t.id_hoa_don != null
            ? { "Mã hóa đơn": t.id_hoa_don, "Khách hàng": t.ten_khach, "Ngày giao dịch": t.ngay_dat, "Số tiền (đ)": Number(t.so_tien || 0), "Phương thức": t.loai_tt, "Trạng thái": t.trang_thai }
            : { "Kỳ": t.label, "Doanh thu (đ)": Number(t.doanh_thu || 0), "Số đơn": Number(t.don || 0) }
        );
        break;
      case "donthue":
        rows = (reportData.trend || []).map((r: any) => ({
          "Kỳ": r.label,
          "Tổng đơn": Number(r.don || 0),
          "Hoàn thành": Number(r.hoan_thanh || 0),
          "Hủy": Number(r.huy || 0),
        }));
        break;
      case "khachhang":
        rows = (reportData.list || []).map((k: any) => ({
          "Tên khách hàng": k.ten,
          "Số điện thoại": k.sdt || "—",
          "Số đơn thuê": Number(k.so_don || 0),
          "Tổng chi tiêu (đ)": Number(k.tong_chi || 0),
          "Lần thuê cuối": k.lan_cuoi || "—",
          "Phân loại": k.loai_khach || "—",
        }));
        break;
      case "xe":
        rows = (reportData.utilization || reportData.byHang || []).map((x: any) => ({
          "Tên xe / Nhãn hiệu": x.ten_xe || x.name,
          "Biển số": x.bien_so || "—",
          "Loại xe": x.loai_xe || "—",
          "Số ngày cho thuê": Number(x.so_ngay || x.value || 0),
          "Tỷ lệ sử dụng (%)": Number(x.ty_le || 0),
          "Doanh thu (đ)": Number(x.doanh_thu || 0),
        }));
        break;
      case "baotri":
        rows = (reportData.chiPhiPerXe || reportData.byLoaiXe || []).map((b: any) => ({
          "Xe / Loại": b.ten_xe || b.name,
          "Số lần bảo trì": Number(b.so_lan || b.value || 0),
          "Chi phí (đ)": Number(b.chi_phi || 0),
        }));
        break;
      case "congviec":
        rows = (reportData.trend || []).map((r: any) => ({
          "Kỳ": r.label,
          "Tổng công việc": Number(r.tong || 0),
          "Hoàn thành": Number(r.hoan_thanh || 0),
          "Đang làm": Number(r.dang_lam || 0),
        }));
        break;
      case "ticket":
        rows = (reportData.trend || []).map((r: any) => ({
          "Kỳ": r.label,
          "Tổng ticket": Number(r.tong || 0),
          "Đang mở": Number(r.dang_mo || 0),
          "Đã đóng": Number(r.da_dong || 0),
        }));
        break;
      case "khuyenmai":
        rows = (reportData.list || reportData.by_ma || []).map((m: any) => ({
          "Mã khuyến mãi": m.ma_km || m.name,
          "Tên chương trình": m.ten_km || "—",
          "Số lần sử dụng": Number(m.so_lan_su_dung || m.value || 0),
          "Giá trị giảm (đ)": Number(m.gia_tri || 0),
          "Trạng thái": m.trang_thai || "—",
        }));
        break;
      case "danhgia":
        rows = (reportData.trend || reportData.topXe || []).map((r: any) => ({
          "Kỳ / Xe": r.label || r.ten_xe,
          "Số đánh giá": Number(r.so_danh_gia || r.value || 0),
          "Điểm TB": Number(r.diem_tb || 0),
        }));
        break;
      default:
        rows = [];
    }

    if (!rows.length) { alert("Không có dữ liệu để xuất cho tab này"); return; }
    exportXLSX(fname, rows, sheetName);
  };

  const tabContent = () => {
    if (loading) return (
      <div className="flex justify-center items-center py-20">
        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
    if (!reportData) return <div className="text-center py-10 text-gray-400 text-sm">Không có dữ liệu</div>;
    switch (activeTab) {
      case "tongquan": return <TabTongQuan data={reportData} stats={stats} />;
      case "doanhthu": return <TabDoanhThu data={reportData} />;
      case "donthue": return <TabDonThue data={reportData} />;
      case "khachhang": return <TabKhachHang data={reportData} />;
      case "xe": return <TabXe data={reportData} />;
      case "vanhanh": return <TabVanHanh data={reportData} />;
      case "baotri": return <TabBaoTri data={reportData} />;
      case "congviec": return <TabCongViec data={reportData} />;
      case "ticket": return <TabTicket data={reportData} />;
      case "khuyenmai": return <TabKhuyenMai data={reportData} />;
      case "danhgia": return <TabDanhGia data={reportData} />;
      default: return null;
    }
  };

  return (
    <div>
      <SectionHeader title="Báo Cáo & Thống Kê" action={
        <div className="flex items-center gap-2">
          <FilterBar filter={filter} onChange={setFilter} />
          <button onClick={handleExport}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-primary text-white hover:bg-primary/90 transition-colors shadow-sm">
            <Download className="w-3.5 h-3.5" />Xuất Excel
          </button>
        </div>
      } />

      <div className="flex gap-1 mb-6 overflow-x-auto pb-1 scrollbar-hide">
        {REPORT_TABS.map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors flex-shrink-0
              ${activeTab === tab.key
                ? "bg-primary text-white shadow-sm"
                : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600"
              }`}>
            {tab.label}
          </button>
        ))}
      </div>

      <div>{tabContent()}</div>
    </div>
  );
}


// ===== ĐÁNH GIÁ =====
