import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  ChiTietDonThue,
  DonThue,
  KhachHang,
  CongViec,
  Xe,
  PhuKien,
  BaoTri,
} from "@workspace/db";
import { eq, inArray, and } from "drizzle-orm";
import { requireStaff } from "../middlewares/auth.js";
import { emailBanGiaoXe, emailThuHoiXe } from "../lib/email.js";

const router: IRouter = Router();

function datePart(d: Date | string | null | undefined): string {
  if (!d) return "";
  if (typeof d === "string") return d.substring(0, 10);
  return d.toISOString().substring(0, 10);
}

function computeStatus(isCompleted: boolean | null, ngayCongViec: string | null, ngayBatDau: string | null): string {
  if (isCompleted) return "hoan_thanh";
  const dateStr = ngayCongViec || ngayBatDau;
  if (!dateStr) return "chua_bat_dau";
  const today = new Date().toISOString().substring(0, 10);
  if (today < dateStr) return "chua_bat_dau";
  if (today === dateStr) return "dang_thuc_hien";
  return "qua_han";
}

// GET /api/calendar — return all CongViec tasks, auto-inserting system ban_giao/thu_hoi rows if needed
router.get("/", requireStaff, async (req, res) => {
  try {
    // ── Step 1: Fetch active rentals that need system tasks ──────────
    const rentals = await db
      .select({
        id_ctdonthue: ChiTietDonThue.id_ctdonthue,
        id_don: ChiTietDonThue.id_don,
        id_xe: ChiTietDonThue.id_xe,
        ngay_thue: ChiTietDonThue.ngay_thue,
        ngay_tra: ChiTietDonThue.ngay_tra,
        trang_thai: DonThue.trang_thai,
        ten_khach: KhachHang.ten,
        sdt_khach: KhachHang.sdt,
      })
      .from(ChiTietDonThue)
      .innerJoin(DonThue, eq(ChiTietDonThue.id_don, DonThue.id_don))
      .innerJoin(KhachHang, eq(DonThue.id_khach, KhachHang.id_khach))
      .where(inArray(DonThue.trang_thai, ["cho_nhan_xe", "dang_thue"]));

    // ── Step 2: Auto-insert missing CongViec rows for system tasks ───
    if (rentals.length > 0) {
      const donIds = [...new Set(rentals.map((r) => r.id_don))];

      const existingCVs = await db
        .select({
          id_don: CongViec.id_don,
          id_xe: CongViec.id_xe,
          loai: CongViec.loai,
        })
        .from(CongViec)
        .where(
          and(
            inArray(CongViec.id_don, donIds),
            inArray(CongViec.loai, ["ban_giao", "thu_hoi"])
          )
        );

      const existingSet = new Set(
        existingCVs.map((cv) => `${cv.id_don}-${cv.loai}-${cv.id_xe}`)
      );

      const toInsert: {
        id_don: number;
        id_xe: number;
        loai: "ban_giao" | "thu_hoi";
        mo_ta: string;
        ngay_bat_dau?: Date | null;
        ngay_ket_thuc?: Date | null;
        ngay_cong_viec?: string;
        is_completed: boolean;
        trang_thai: "chua_bat_dau" | "dang_thuc_hien" | "hoan_thanh" | "qua_han";
      }[] = [];

      for (const r of rentals) {
        // ban_giao: only for cho_nhan_xe state
        if (r.trang_thai === "cho_nhan_xe" && r.ngay_thue) {
          const key = `${r.id_don}-ban_giao-${r.id_xe}`;
          if (!existingSet.has(key)) {
            const dateStr = datePart(r.ngay_thue);
            const dateObj = r.ngay_thue instanceof Date ? r.ngay_thue : new Date(r.ngay_thue);
            toInsert.push({
              id_don: r.id_don,
              id_xe: r.id_xe,
              loai: "ban_giao",
              mo_ta: `Bàn giao xe cho ${r.ten_khach || "khách hàng"}`,
              ngay_bat_dau: dateObj,
              ngay_cong_viec: dateStr,
              is_completed: false,
              trang_thai: computeStatus(false, dateStr, null) as any,
            });
            existingSet.add(key);
          }
        }

        // thu_hoi: for cho_nhan_xe and dang_thue state
        if (r.ngay_tra) {
          const key = `${r.id_don}-thu_hoi-${r.id_xe}`;
          if (!existingSet.has(key)) {
            const dateStr = datePart(r.ngay_tra);
            const dateObj = r.ngay_tra instanceof Date ? r.ngay_tra : new Date(r.ngay_tra);
            toInsert.push({
              id_don: r.id_don,
              id_xe: r.id_xe,
              loai: "thu_hoi",
              mo_ta: `Thu hồi xe từ ${r.ten_khach || "khách hàng"}`,
              ngay_bat_dau: dateObj,
              ngay_ket_thuc: dateObj,
              ngay_cong_viec: dateStr,
              is_completed: false,
              trang_thai: computeStatus(false, dateStr, null) as any,
            });
            existingSet.add(key);
          }
        }
      }

      if (toInsert.length > 0) {
        await db.insert(CongViec).values(toInsert);
      }
    }

    // ── Step 3: Query ALL CongViec records ───────────────────────────
    const allCVs = await db.select().from(CongViec);

    // ── Step 4: Batch-fetch related data ─────────────────────────────
    // Xe
    const xeIds = [...new Set(allCVs.map((c) => c.id_xe).filter(Boolean) as number[])];
    const xeMap: Record<number, any> = {};
    if (xeIds.length > 0) {
      const rows = await db.select().from(Xe).where(inArray(Xe.id_xe, xeIds));
      for (const x of rows) xeMap[x.id_xe] = x;
    }

    // PhuKien
    const pkIds = [...new Set(allCVs.map((c) => c.id_phukien).filter(Boolean) as number[])];
    const pkMap: Record<number, any> = {};
    if (pkIds.length > 0) {
      const rows = await db
        .select({
          id_phukien: PhuKien.id_phukien,
          ten_phu_kien: PhuKien.ten_phu_kien,
          gia: PhuKien.gia,
          ten_xe: Xe.ten_xe,
          bien_so: Xe.bien_so,
        })
        .from(PhuKien)
        .leftJoin(Xe, eq(PhuKien.id_xe, Xe.id_xe))
        .where(inArray(PhuKien.id_phukien, pkIds));
      for (const p of rows) pkMap[p.id_phukien] = p;
    }

    // KhachHang info for ban_giao / thu_hoi (via DonThue)
    const donCVIds = [...new Set(allCVs.map((c) => c.id_don).filter(Boolean) as number[])];
    const donMap: Record<number, { ten_khach: string; sdt_khach: string; ma_don: string }> = {};
    if (donCVIds.length > 0) {
      const rows = await db
        .select({
          id_don: DonThue.id_don,
          ten: KhachHang.ten,
          sdt: KhachHang.sdt,
        })
        .from(DonThue)
        .innerJoin(KhachHang, eq(DonThue.id_khach, KhachHang.id_khach))
        .where(inArray(DonThue.id_don, donCVIds));
      for (const r of rows) {
        donMap[r.id_don] = {
          ten_khach: r.ten,
          sdt_khach: r.sdt,
          ma_don: `DH${String(r.id_don).padStart(5, "0")}`,
        };
      }
    }

    // ── Step 5: Build task list ───────────────────────────────────────
    const tasks: any[] = [];

    for (const c of allCVs) {
      const dateField = datePart(c.ngay_cong_viec) || datePart(c.ngay_bat_dau);
      if (!dateField) continue;

      const xeInfo = c.id_xe ? (xeMap[c.id_xe] ?? null) : null;
      const pkInfo = c.id_phukien ? (pkMap[c.id_phukien] ?? null) : null;
      const donInfo = c.id_don ? (donMap[c.id_don] ?? null) : null;

      const loai = c.loai ?? "khac";

      let label = c.mo_ta || "Công việc";
      if (loai === "ban_giao") label = "Bàn giao xe";
      else if (loai === "thu_hoi") label = "Thu hồi xe";
      else if (loai === "bao_tri") label = "Bảo trì";

      const computedStatus = computeStatus(c.is_completed, datePart(c.ngay_cong_viec), c.ngay_bat_dau);

      tasks.push({
        id: `cv-${c.id_congviec}`,
        loai,
        date: dateField,
        date_end: c.ngay_ket_thuc ? datePart(c.ngay_ket_thuc) : undefined,
        label,
        mo_ta: c.mo_ta,
        trang_thai: computedStatus,
        is_completed: c.is_completed ?? false,
        ref_type: loai === "bao_tri" ? "bao_tri" : loai === "ban_giao" || loai === "thu_hoi" ? "don_thue" : null,
        ref_id: loai === "bao_tri" ? (c.id_baotri ?? null) : (c.id_don ?? null),
        ma_don: donInfo?.ma_don ?? null,
        ten_khach: donInfo?.ten_khach ?? null,
        sdt_khach: donInfo?.sdt_khach ?? null,
        xe_info: xeInfo
          ? {
              id_xe: xeInfo.id_xe,
              ten_xe: xeInfo.ten_xe,
              bien_so: xeInfo.bien_so,
              loai_xe: xeInfo.loai_xe,
              hang_xe: xeInfo.hang_xe,
              mau_xe: xeInfo.mau_xe,
              nam_san_xuat: xeInfo.nam_san_xuat,
              gia_thue: xeInfo.gia_thue,
              trang_thai: xeInfo.trang_thai,
            }
          : null,
        phukien_info: pkInfo
          ? {
              id_phukien: pkInfo.id_phukien,
              ten_phu_kien: pkInfo.ten_phu_kien,
              ten_xe: pkInfo.ten_xe,
              bien_so: pkInfo.bien_so,
              gia: pkInfo.gia,
            }
          : null,
      });
    }

    res.json({ tasks });
  } catch (err) {
    req.log.error({ err }, "Calendar tasks error");
    res.status(500).json({ error: "Internal Error" });
  }
});

// PATCH /api/calendar/:taskId/complete — toggle is_completed and cascade
router.patch("/:taskId/complete", requireStaff, async (req, res) => {
  const { taskId } = req.params;
  const { is_completed } = req.body;

  try {
    if (!taskId.startsWith("cv-")) {
      res.status(400).json({ error: "Unknown task type" });
      return;
    }

    const cvId = parseInt(taskId.replace("cv-", ""));

    // Fetch current record
    const [current] = await db.select().from(CongViec).where(eq(CongViec.id_congviec, cvId)).limit(1);
    if (!current) {
      res.status(404).json({ error: "Not Found" });
      return;
    }

    const newIsCompleted = Boolean(is_completed);
    const computedStatus = computeStatus(newIsCompleted, datePart(current.ngay_cong_viec), current.ngay_bat_dau);

    const [cv] = await db
      .update(CongViec)
      .set({ is_completed: newIsCompleted, trang_thai: computedStatus as any })
      .where(eq(CongViec.id_congviec, cvId))
      .returning();

    if (!cv) {
      res.status(404).json({ error: "Not Found" });
      return;
    }

    // Cascade when marking complete
    if (newIsCompleted) {
      if (cv.loai === "ban_giao" && cv.id_don) {
        // Update order → Đang thuê
        await db
          .update(DonThue)
          .set({ trang_thai: "dang_thue" })
          .where(eq(DonThue.id_don, cv.id_don));
        // Update all vehicles in the order → Đang thuê
        const chiTiet = await db
          .select()
          .from(ChiTietDonThue)
          .where(eq(ChiTietDonThue.id_don, cv.id_don));
        for (const ct of chiTiet) {
          await db
            .update(Xe)
            .set({ trang_thai: "dang_thue" })
            .where(eq(Xe.id_xe, ct.id_xe));
        }
        // Gửi email bàn giao xe cho khách
        const [don] = await db.select().from(DonThue).where(eq(DonThue.id_don, cv.id_don)).limit(1);
        if (don?.id_khach) {
          const [kh] = await db.select().from(KhachHang).where(eq(KhachHang.id_khach, don.id_khach)).limit(1);
          const firstXe = chiTiet[0] ? await db.select().from(Xe).where(eq(Xe.id_xe, chiTiet[0].id_xe)).limit(1) : [];
          if (kh?.email) {
            emailBanGiaoXe({
              email: kh.email,
              ten: kh.ten ?? "Quý khách",
              id_don: cv.id_don,
              bien_so: firstXe[0]?.bien_so ?? "—",
              ngay_ban_giao: cv.ngay_cong_viec ?? new Date(),
            }).catch(() => {});
          }
        }
      } else if (cv.loai === "thu_hoi" && cv.id_don) {
        await db
          .update(DonThue)
          .set({ trang_thai: "hoan_tat" })
          .where(eq(DonThue.id_don, cv.id_don));
        // Update all vehicles back to san_sang
        const chiTiet = await db
          .select()
          .from(ChiTietDonThue)
          .where(eq(ChiTietDonThue.id_don, cv.id_don));
        for (const ct of chiTiet) {
          await db
            .update(Xe)
            .set({ trang_thai: "san_sang" })
            .where(eq(Xe.id_xe, ct.id_xe));
        }
        // Gửi email thu hồi xe cho khách
        const [don] = await db.select().from(DonThue).where(eq(DonThue.id_don, cv.id_don)).limit(1);
        if (don?.id_khach) {
          const [kh] = await db.select().from(KhachHang).where(eq(KhachHang.id_khach, don.id_khach)).limit(1);
          const firstXe = chiTiet[0] ? await db.select().from(Xe).where(eq(Xe.id_xe, chiTiet[0].id_xe)).limit(1) : [];
          if (kh?.email) {
            emailThuHoiXe({
              email: kh.email,
              ten: kh.ten ?? "Quý khách",
              id_don: cv.id_don,
              bien_so: firstXe[0]?.bien_so ?? "—",
            }).catch(() => {});
          }
        }
      } else if (cv.loai === "bao_tri" && cv.id_baotri) {
        // Fetch the BaoTri to get linked xe
        const [bt] = await db.select().from(BaoTri).where(eq(BaoTri.id_baotri, cv.id_baotri)).limit(1);
        await db
          .update(BaoTri)
          .set({ trang_thai: "hoan_thanh" as any })
          .where(eq(BaoTri.id_baotri, cv.id_baotri));
        // Update vehicle status back to san_sang
        if (bt?.id_xe) {
          await db.update(Xe).set({ trang_thai: "san_sang" }).where(eq(Xe.id_xe, bt.id_xe));
        }
      }
    }

    res.json({ success: true, trang_thai: computedStatus, is_completed: newIsCompleted });
  } catch (err) {
    req.log.error({ err }, "Task complete update error");
    res.status(500).json({ error: "Internal Error" });
  }
});

export default router;
