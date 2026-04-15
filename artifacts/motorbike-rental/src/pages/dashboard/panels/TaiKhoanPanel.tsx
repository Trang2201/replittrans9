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
} from "./shared";

export function TaiKhoanPanel() {
  const { data, loading, refresh } = useFetch<any>(`${API}/taikhoan?limit=30`);
  const handleToggle = async (id: number, active: boolean) => {
    await fetch(`${API}/taikhoan/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ active: !active }) });
    refresh();
  };
  return (
    <div>
      <SectionHeader title="Quản lý Tài Khoản" action={<Btn variant="ghost" onClick={refresh}><RefreshCw className="w-3 h-3" /></Btn>} />
      {loading ? <Spinner /> : (
        <Table
          cols={["#", "Tên đăng nhập", "Vai trò", "Liên kết", "Ngày tạo", "Trạng thái"]}
          rows={(data?.data || []).map((t: any) => [
            t.id_taikhoan, t.ten_tai_khoan, <Badge status={t.vai_tro} />,
            t.id_khach ? `KH#${t.id_khach}` : "—",
            fmtDate(t.ngay_tao),
            <Btn size="sm" variant={t.active !== false ? "danger" : "secondary"} onClick={() => handleToggle(t.id_taikhoan, t.active !== false)}>
              {t.active !== false ? <><Ban className="w-3 h-3" />Khoá</> : <><Check className="w-3 h-3" />Mở</>}
            </Btn>,
          ])}
        />
      )}
    </div>
  );
}

// ===== THONG BAO =====
const ADMIN_NOTIF_LOAI: Record<string, { label: string; colorCls: string }> = {
  don_moi:      { label: "Đơn mới",    colorCls: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300" },
  gia_han:      { label: "Gia hạn",    colorCls: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-300" },
  tin_nhan_moi: { label: "Tin nhắn",   colorCls: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300" },
  ticket_moi:   { label: "Ticket",     colorCls: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300" },
  hop_dong_ky:  { label: "Hợp đồng",  colorCls: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300" },
  dat_coc:      { label: "Đặt cọc",   colorCls: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300" },
  giay_to_moi:  { label: "Giấy tờ",   colorCls: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300" },
  danh_gia_moi: { label: "Đánh giá",  colorCls: "bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-300" },
};

