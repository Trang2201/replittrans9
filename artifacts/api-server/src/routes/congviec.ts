import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { CongViec, NhanVien, BaoTri } from "@workspace/db";
import { eq, desc, sql } from "drizzle-orm";
import { requireStaff } from "../middlewares/auth.js";

const router: IRouter = Router();

function toDate(val: string | Date | null | undefined): Date | null {
  if (!val) return null;
  if (val instanceof Date) return val;
  const d = new Date(val);
  return isNaN(d.getTime()) ? null : d;
}

function toDateStr(val: string | Date | null | undefined): string | null {
  if (!val) return null;
  if (val instanceof Date) return val.toISOString().substring(0, 10);
  if (typeof val === "string") return val.substring(0, 10);
  return null;
}

function computeStatus(isCompleted: boolean, ngayCongViec: string | Date | null, ngayBatDau: string | Date | null): string {
  if (isCompleted) return "hoan_thanh";
  const dateStr = toDateStr(ngayCongViec) || toDateStr(ngayBatDau);
  if (!dateStr) return "chua_bat_dau";
  const today = new Date().toISOString().substring(0, 10);
  if (today < dateStr) return "chua_bat_dau";
  if (today === dateStr) return "dang_thuc_hien";
  return "qua_han";
}

router.get("/", requireStaff, async (req, res) => {
  const { trang_thai, id_nhanvien, page = "1", limit = "50" } = req.query as Record<string, string>;
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const offset = (pageNum - 1) * limitNum;
  try {
    const conditions: any[] = [];
    if (id_nhanvien) conditions.push(eq(CongViec.id_nhanvien, parseInt(id_nhanvien)));

    const all = await db.select({
      id_congviec: CongViec.id_congviec,
      id_nhanvien: CongViec.id_nhanvien,
      id_baotri: CongViec.id_baotri,
      id_don: CongViec.id_don,
      loai: CongViec.loai,
      mo_ta: CongViec.mo_ta,
      ngay_bat_dau: CongViec.ngay_bat_dau,
      ngay_ket_thuc: CongViec.ngay_ket_thuc,
      ngay_cong_viec: CongViec.ngay_cong_viec,
      is_completed: CongViec.is_completed,
      ten_nhanvien: NhanVien.ten,
    })
      .from(CongViec)
      .leftJoin(NhanVien, eq(NhanVien.id_nhanvien, CongViec.id_nhanvien))
      .where(conditions.length === 1 ? conditions[0] : undefined)
      .orderBy(desc(CongViec.id_congviec))
      .limit(limitNum)
      .offset(offset);

    const withStatus = all.map(c => ({
      ...c,
      trang_thai: computeStatus(c.is_completed ?? false, c.ngay_cong_viec, c.ngay_bat_dau),
    }));

    const filtered = trang_thai ? withStatus.filter(c => c.trang_thai === trang_thai) : withStatus;

    const totalResult = await db.select({ count: sql<number>`count(*)` }).from(CongViec);
    const total = Number(totalResult[0]?.count || 0);

    res.json({ data: filtered, total, page: pageNum });
  } catch (err) {
    req.log.error({ err }, "List congviec error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/", requireStaff, async (req, res) => {
  const { id_nhanvien, id_baotri, id_don, id_xe, id_phukien, loai, mo_ta, ngay_bat_dau, ngay_ket_thuc, ngay_cong_viec } = req.body;
  if (!mo_ta) { res.status(400).json({ error: "Bad Request", message: "Thiếu mô tả" }); return; }
  if (!ngay_cong_viec && !ngay_bat_dau) { res.status(400).json({ error: "Bad Request", message: "Thiếu ngày công việc" }); return; }
  try {
    const dateField = ngay_cong_viec || ngay_bat_dau;
    const ngayBatDauDate = toDate(ngay_bat_dau);
    const ngayKetThucDate = toDate(ngay_ket_thuc || ngay_bat_dau);
    const initStatus = computeStatus(false, dateField, null);
    const [cv] = await db.insert(CongViec).values({
      id_nhanvien: id_nhanvien ? parseInt(id_nhanvien) : null,
      id_baotri: id_baotri ? parseInt(id_baotri) : null,
      id_don: id_don ? parseInt(id_don) : null,
      id_xe: id_xe ? parseInt(id_xe) : null,
      id_phukien: id_phukien ? parseInt(id_phukien) : null,
      loai, mo_ta,
      ngay_bat_dau: ngayBatDauDate,
      ngay_ket_thuc: ngayKetThucDate,
      ngay_cong_viec: ngay_cong_viec || ngay_bat_dau || null,
      is_completed: false,
      trang_thai: initStatus as any,
    }).returning();
    if (id_baotri && (ngay_bat_dau || ngay_ket_thuc)) {
      const dateUpdate: Record<string, Date | null> = {};
      if (ngay_bat_dau) dateUpdate.ngay_bat_dau = ngayBatDauDate;
      if (ngay_ket_thuc) dateUpdate.ngay_ket_thuc = toDate(ngay_ket_thuc);
      await db.update(BaoTri).set(dateUpdate).where(eq(BaoTri.id_baotri, parseInt(id_baotri)));
    }
    res.status(201).json({ ...cv, trang_thai: initStatus });
  } catch (err) {
    req.log.error({ err }, "Create congviec error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.put("/:id", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  const { is_completed, mo_ta, ngay_bat_dau, ngay_ket_thuc, ngay_cong_viec, id_nhanvien, id_xe, id_phukien } = req.body;
  try {
    const updateData: any = {};
    if (mo_ta !== undefined) updateData.mo_ta = mo_ta;
    if (ngay_bat_dau) updateData.ngay_bat_dau = toDate(ngay_bat_dau);
    if (ngay_ket_thuc !== undefined) updateData.ngay_ket_thuc = ngay_ket_thuc ? toDate(ngay_ket_thuc) : null;
    if (ngay_cong_viec !== undefined) updateData.ngay_cong_viec = ngay_cong_viec || null;
    if (id_nhanvien) updateData.id_nhanvien = parseInt(id_nhanvien);
    if (id_xe !== undefined) updateData.id_xe = id_xe ? parseInt(id_xe) : null;
    if (id_phukien !== undefined) updateData.id_phukien = id_phukien ? parseInt(id_phukien) : null;

    if (is_completed !== undefined) {
      updateData.is_completed = Boolean(is_completed);
    }

    const [current] = await db.select().from(CongViec).where(eq(CongViec.id_congviec, id)).limit(1);
    if (!current) { res.status(404).json({ error: "Not Found" }); return; }

    const newIsCompleted = is_completed !== undefined ? Boolean(is_completed) : current.is_completed;
    const newNgayCongViec = ngay_cong_viec !== undefined ? (ngay_cong_viec || null) : current.ngay_cong_viec;
    const newNgayBatDau = ngay_bat_dau ? toDate(ngay_bat_dau) : current.ngay_bat_dau;
    updateData.trang_thai = computeStatus(newIsCompleted ?? false, newNgayCongViec, newNgayBatDau) as any;

    const [cv] = await db.update(CongViec).set(updateData).where(eq(CongViec.id_congviec, id)).returning();
    if (!cv) { res.status(404).json({ error: "Not Found" }); return; }
    if (current.id_baotri && (ngay_bat_dau || ngay_ket_thuc !== undefined)) {
      const dateUpdate: Record<string, Date | null> = {};
      if (ngay_bat_dau) dateUpdate.ngay_bat_dau = toDate(ngay_bat_dau);
      if (ngay_ket_thuc !== undefined) dateUpdate.ngay_ket_thuc = ngay_ket_thuc ? toDate(ngay_ket_thuc) : null;
      await db.update(BaoTri).set(dateUpdate).where(eq(BaoTri.id_baotri, current.id_baotri));
    }
    res.json({ ...cv, trang_thai: updateData.trang_thai });
  } catch (err) {
    req.log.error({ err }, "Update congviec error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.delete("/:id", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    await db.delete(CongViec).where(eq(CongViec.id_congviec, id));
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Delete congviec error");
    res.status(500).json({ error: "Internal Error" });
  }
});

export default router;
