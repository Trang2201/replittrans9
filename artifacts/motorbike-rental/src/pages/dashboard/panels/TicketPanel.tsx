import { useState, useEffect, useRef, useCallback, Fragment } from "react";
import { useSearch } from "wouter";
import { useAuth } from "@/lib/auth-context";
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

function parseTicketContent(noi_dung: string) {
  const lines = (noi_dung || "").split("\n");
  const imgLines = lines.filter(l => {
    const t = l.trim();
    return /^(https?:\/\/.+\.(jpg|jpeg|png|gif|webp|bmp)(\?.*)?$|\/api\/uploads\/.+)$/i.test(t);
  });
  const textLines = lines.filter(l => !imgLines.includes(l));
  return { text: textLines.join("\n").trim(), images: imgLines.map(l => l.trim()) };
}

export function TicketPanel() {
  const { token } = useAuth();
  const search = useSearch();
  const [page, setPage] = useState(1);
  const [filterStatus, setFilterStatus] = useState("");
  const [searchTicket, setSearchTicket] = useState("");
  const url = `${API}/ticket?page=${page}&limit=10${filterStatus ? `&trang_thai=${filterStatus}` : ""}`;
  const { data, loading, refresh } = useFetch<any>(url, [page, filterStatus]);
  const [selectedTicket, setSelectedTicket] = useState<any>(null);

  const TICKET_FILTERS = [
    { value: "", label: "Tất cả" },
    { value: "cho_tiep_nhan", label: "Chờ tiếp nhận" },
    { value: "dang_xu_ly", label: "Đang xử lý" },
    { value: "da_xu_ly", label: "Đã xử lý" },
    { value: "da_dong", label: "Đã đóng" },
  ];
  const [detail, setDetail] = useState<any>(null);
  const [replyText, setReplyText] = useState("");
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [replyImgUrls, setReplyImgUrls] = useState<string[]>([]);
  const [replyImgUploading, setReplyImgUploading] = useState(false);
  const replyFileRef = useRef<HTMLInputElement>(null);

  const openTicket = async (t: any) => {
    setSelectedTicket(t); setLoadingDetail(true);
    setReplyText(""); setReplyImgUrls([]);
    try {
      const r = await fetch(`${API}/ticket/${t.id_ticket}`);
      const d = await r.json();
      setDetail(d);
    } finally { setLoadingDetail(false); }
  };

  useEffect(() => {
    const params = new URLSearchParams(search);
    const idParam = params.get("id");
    if (idParam && data?.data?.length) {
      const found = data.data.find((t: any) => String(t.id_ticket) === idParam);
      if (found && (!selectedTicket || selectedTicket.id_ticket !== found.id_ticket)) {
        openTicket(found);
      }
    }
  }, [search, data]);

  const handleReplyImgChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files?.length) return;
    setReplyImgUploading(true);
    try {
      const form = new FormData();
      Array.from(files).forEach(f => form.append("images", f));
      const r = await fetch(`${API}/upload/images`, { method: "POST", headers: token ? { Authorization: `Bearer ${token}` } : {}, body: form });
      const d = await r.json();
      if (d.urls?.length) setReplyImgUrls(prev => [...prev, ...d.urls]);
    } finally { setReplyImgUploading(false); if (replyFileRef.current) replyFileRef.current.value = ""; }
  };

  const sendReply = async () => {
    if ((!replyText.trim() && !replyImgUrls.length) || !selectedTicket) return;
    const noi_dung = [replyText.trim(), ...replyImgUrls].filter(Boolean).join("\n");
    await authFetch(`${API}/ticket/${selectedTicket.id_ticket}/reply`, "POST", { noi_dung });
    setReplyText(""); setReplyImgUrls([]);
    await openTicket(selectedTicket); refresh();
  };
  const updateStatus = async (id: number, trang_thai: string) => {
    await authFetch(`${API}/ticket/${id}`, "PUT", { trang_thai });
    refresh(); if (selectedTicket?.id_ticket === id) setSelectedTicket((p: any) => ({ ...p, trang_thai }));
  };

  const ticketList = searchTicket
    ? (data?.data || []).filter((t: any) => {
        const q = searchTicket.toLowerCase();
        return (t.tieu_de || "").toLowerCase().includes(q) || String(t.id_ticket).includes(q) || String(t.id_khach).includes(q);
      })
    : (data?.data || []);

  return (
    <div className="flex gap-4 h-[calc(100vh-160px)]">
      <div className={`${selectedTicket ? "w-96" : "w-full"} flex flex-col`}>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">Quản lý Ticket</h2>
          <Btn variant="ghost" onClick={refresh}><RefreshCw className="w-3 h-3" /></Btn>
        </div>
        <div className="relative mb-3">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
          <input value={searchTicket} onChange={e => { setSearchTicket(e.target.value); setPage(1); }}
            placeholder="Tìm tiêu đề, mã ticket..."
            className="w-full pl-8 pr-3 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/40" />
          {searchTicket && <button onClick={() => setSearchTicket("")} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"><X className="w-3.5 h-3.5" /></button>}
        </div>
        <FilterPills value={filterStatus} onChange={v => { setFilterStatus(v); setPage(1); }} options={TICKET_FILTERS} />
        {loading ? <Spinner /> : (
          <div className="flex-1 overflow-y-auto space-y-2">
            {ticketList.map((t: any) => (
              <div key={t.id_ticket} onClick={() => openTicket(t)}
                className={`flex items-start gap-3 p-4 rounded-xl cursor-pointer border-l-4 transition-all ${selectedTicket?.id_ticket === t.id_ticket ? "border-l-[#E4EC04] bg-yellow-50/40 dark:bg-yellow-900/10 ring-1 ring-gray-200 dark:ring-gray-700" : "border-l-transparent bg-white dark:bg-gray-800 ring-1 ring-gray-100 dark:ring-gray-700 hover:border-l-[#E4EC04] hover:bg-yellow-50/20 dark:hover:bg-yellow-900/5"}`}>
                <span className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${t.trang_thai === "cho_tiep_nhan" ? "bg-yellow-500" : t.trang_thai === "dang_xu_ly" ? "bg-blue-500" : "bg-gray-400"}`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-sm text-gray-800 dark:text-gray-200 truncate">{t.tieu_de}</span>
                    <Badge status={t.trang_thai} />
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">#{t.id_ticket} · KH#{t.id_khach} · {fmtDate(t.thoi_gian_tao)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
        <Pagination page={page} totalPages={data?.total_pages || 1} onPage={setPage} />
      </div>
      {selectedTicket && (
        <div className="flex-1 flex flex-col border dark:border-gray-700 rounded-xl overflow-hidden bg-white dark:bg-gray-800">
          <div className="px-4 py-3 border-b dark:border-gray-700 flex items-start justify-between">
            <div>
              <h3 className="font-semibold text-sm text-gray-900 dark:text-white">{selectedTicket.tieu_de}</h3>
              <div className="flex items-center gap-2 mt-1"><Badge status={selectedTicket.trang_thai} /><span className="text-xs text-gray-400">#{selectedTicket.id_ticket}</span></div>
            </div>
            <div className="flex gap-2 items-center">
              {selectedTicket.trang_thai !== "da_dong" && (
                <button onClick={() => updateStatus(selectedTicket.id_ticket, "da_dong")}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-500 hover:bg-red-600 text-white transition-colors shadow-sm">
                  <Lock className="w-3 h-3" />Đóng ticket
                </button>
              )}
              <button onClick={() => setSelectedTicket(null)} className="text-gray-400 hover:text-gray-600 p-1"><X className="w-4 h-4" /></button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto px-4 py-3 bg-gray-50/50 dark:bg-gray-900/50 space-y-3">
            {loadingDetail ? <Spinner /> : <>
              <div className="bg-white dark:bg-gray-800 rounded-xl p-3 border dark:border-gray-700">
                <p className="text-xs font-semibold text-gray-500 mb-1">Nội dung yêu cầu:</p>
                {(() => { const { text, images } = parseTicketContent(detail?.noi_dung || selectedTicket.noi_dung || ""); return (<>
                  {text && <p className="text-sm text-gray-700 dark:text-gray-300">{text}</p>}
                  {images.length > 0 && <div className="flex flex-wrap gap-2 mt-2">{images.map((url, i) => <a key={i} href={url} target="_blank" rel="noreferrer"><img src={url} alt="" className="h-24 rounded-lg object-cover border dark:border-gray-600 hover:opacity-90 transition-opacity" /></a>)}</div>}
                </>); })()}
              </div>
              {(detail?.phan_hoi || []).map((p: any, i: number) => {
                const { text, images } = parseTicketContent(p.noi_dung || "");
                return (
                  <div key={i} className={`flex ${p.nguoi_gui === "admin" ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-sm px-3 py-2 rounded-xl text-sm ${p.nguoi_gui === "admin" ? "bg-primary text-white" : "bg-white dark:bg-gray-800 border dark:border-gray-700"}`}>
                      <p className={`text-xs font-medium mb-1 ${p.nguoi_gui === "admin" ? "text-white/70" : "text-gray-400"}`}>{p.ten_nguoi || (p.nguoi_gui === "admin" ? "Admin" : "Khách hàng")}</p>
                      {text && <p className={p.nguoi_gui !== "admin" ? "text-gray-700 dark:text-gray-300" : ""}>{text}</p>}
                      {images.length > 0 && <div className="flex flex-wrap gap-1.5 mt-1.5">{images.map((url, j) => <a key={j} href={url} target="_blank" rel="noreferrer"><img src={url} alt="" className="h-20 rounded-lg object-cover border border-white/20 hover:opacity-90 transition-opacity" /></a>)}</div>}
                    </div>
                  </div>
                );
              })}
            </>}
          </div>
          {selectedTicket.trang_thai !== "da_dong" && (
            <div className="px-4 py-3 bg-white dark:bg-gray-800 border-t dark:border-gray-700 space-y-2">
              {replyImgUrls.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {replyImgUrls.map((url, i) => (
                    <div key={i} className="relative group">
                      <img src={url} alt="" className="h-14 rounded-lg object-cover border dark:border-gray-600" />
                      <button onClick={() => setReplyImgUrls(prev => prev.filter((_, j) => j !== i))} className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"><X className="w-2.5 h-2.5" /></button>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex gap-2">
                <input ref={replyFileRef} type="file" accept="image/*" multiple className="hidden" onChange={handleReplyImgChange} />
                <button onClick={() => replyFileRef.current?.click()} disabled={replyImgUploading}
                  className="w-9 h-9 rounded-lg border dark:border-gray-600 flex items-center justify-center text-gray-400 hover:text-primary hover:border-primary transition-colors flex-shrink-0 disabled:opacity-50">
                  {replyImgUploading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Paperclip className="w-4 h-4" />}
                </button>
                <input value={replyText} onChange={e => setReplyText(e.target.value)} onKeyDown={e => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), sendReply())}
                  placeholder="Phản hồi ticket..." className="flex-1 px-3 py-2 text-sm rounded-lg border dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50" />
                <Btn onClick={sendReply} disabled={!replyText.trim() && !replyImgUrls.length}><Send className="w-4 h-4" /></Btn>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ===== NHAN VIEN =====
