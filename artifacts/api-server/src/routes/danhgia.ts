import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { DanhGia, KhachHang, ChiTietDonThue, DonThue, Xe } from "@workspace/db";
import { eq, and, isNull, isNotNull, gte, lte, inArray } from "drizzle-orm";
import { requireAuth, requireStaff } from "../middlewares/auth.js";
import { taoThongBaoAdmin } from "../lib/thongbaoadmin.js";
import { taoThongBao } from "../lib/thongbao.js";
import OpenAI from "openai";

const router: IRouter = Router();

function getOpenAI() {
  return new OpenAI({
    apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
    baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
  });
}

router.get("/", async (req, res) => {
  const { id_xe, so_sao, co_hinh_anh, chua_phan_hoi, tu_ngay, den_ngay } = req.query as Record<string, string>;
  try {
    const conditions: any[] = [];
    if (id_xe) {
      const ctdt = await db.select({ id_don: ChiTietDonThue.id_don }).from(ChiTietDonThue).where(eq(ChiTietDonThue.id_xe, parseInt(id_xe)));
      const ids = ctdt.map(r => r.id_don);
      if (ids.length === 0) { res.json({ data: [], avg_so_sao: null }); return; }
      conditions.push(inArray(DanhGia.id_don, ids));
    }
    if (so_sao) conditions.push(eq(DanhGia.so_sao, parseInt(so_sao)));
    if (co_hinh_anh === "1") conditions.push(isNotNull(DanhGia.hinh_anh));
    if (chua_phan_hoi === "1") conditions.push(isNull(DanhGia.phan_hoi));
    if (tu_ngay) conditions.push(gte(DanhGia.thoi_gian_tao, new Date(tu_ngay)));
    if (den_ngay) {
      const d = new Date(den_ngay);
      d.setDate(d.getDate() + 1);
      conditions.push(lte(DanhGia.thoi_gian_tao, d));
    }

    const query = db.select({ DanhGia, ten_khach: KhachHang.ten })
      .from(DanhGia)
      .innerJoin(DonThue, eq(DonThue.id_don, DanhGia.id_don))
      .innerJoin(KhachHang, eq(KhachHang.id_khach, DonThue.id_khach));

    const all = conditions.length > 0 ? await query.where(and(...conditions)) : await query;
    const data = all.map(r => ({ ...r.DanhGia, ten_khach: r.ten_khach }));
    const avg = data.length > 0 ? data.reduce((s, d) => s + d.so_sao, 0) / data.length : null;
    res.json({ data, avg_so_sao: avg ? Math.round(avg * 10) / 10 : null });
  } catch (err) {
    req.log.error({ err }, "List danh gia error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/by-don/:id_don", requireAuth, async (req, res) => {
  const id_don = parseInt(req.params.id_don);
  try {
    const [dg] = await db.select().from(DanhGia).where(eq(DanhGia.id_don, id_don)).limit(1);
    res.json(dg || null);
  } catch (err) {
    req.log.error({ err }, "Get danh gia by don error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/:id", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    const [dg] = await db.select().from(DanhGia).where(eq(DanhGia.id_danhgia, id)).limit(1);
    if (!dg) { res.status(404).json({ error: "Not Found" }); return; }

    const [donInfo] = await db.select({
      don: DonThue,
    }).from(DonThue).where(eq(DonThue.id_don, dg.id_don)).limit(1);

    const [khachInfo] = await db.select({ ten: KhachHang.ten, sdt: KhachHang.sdt, email: KhachHang.email })
      .from(KhachHang).where(eq(KhachHang.id_khach, dg.id_khach)).limit(1);

    const ctdt = await db.select({ id_xe: ChiTietDonThue.id_xe })
      .from(ChiTietDonThue).where(eq(ChiTietDonThue.id_don, dg.id_don));

    const xeList = ctdt.length > 0
      ? await db.select({ ten_xe: Xe.ten_xe, bien_so: Xe.bien_so, id_xe: Xe.id_xe })
          .from(Xe).where(inArray(Xe.id_xe, ctdt.map(c => c.id_xe)))
      : [];

    res.json({
      ...dg,
      khach: khachInfo || null,
      don: donInfo?.don || null,
      xe: xeList,
    });
  } catch (err) {
    req.log.error({ err }, "Get danh gia detail error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/", requireAuth, async (req, res) => {
  const user = req.user!;
  if (!user.id_khach) { res.status(403).json({ error: "Forbidden" }); return; }

  const { id_don, so_sao, noi_dung, hinh_anh } = req.body;
  if (!id_don || !so_sao) { res.status(400).json({ error: "Bad Request", message: "Thiếu thông tin đánh giá" }); return; }
  if (so_sao < 1 || so_sao > 5) { res.status(400).json({ error: "Bad Request", message: "Số sao phải từ 1-5" }); return; }

  try {
    const [existing] = await db.select().from(DanhGia).where(eq(DanhGia.id_don, id_don)).limit(1);
    if (existing) { res.status(409).json({ error: "Conflict", message: "Đã đánh giá đơn thuê này rồi" }); return; }

    const [don] = await db.select().from(DonThue)
      .where(and(eq(DonThue.id_don, id_don), eq(DonThue.id_khach, user.id_khach!)))
      .limit(1);
    if (!don) { res.status(403).json({ error: "Forbidden" }); return; }
    if (don.trang_thai !== "hoan_tat") {
      res.status(400).json({ error: "Bad Request", message: "Chỉ có thể đánh giá đơn thuê đã hoàn tất" }); return;
    }

    const [dg] = await db.insert(DanhGia).values({
      id_don,
      id_khach: user.id_khach!,
      so_sao,
      noi_dung: noi_dung || null,
      hinh_anh: hinh_anh || null,
    }).returning();
    const stars = "★".repeat(so_sao) + "☆".repeat(5 - so_sao);
    const preview = noi_dung ? (noi_dung.length > 60 ? noi_dung.slice(0, 60) + "..." : noi_dung) : "(không có nội dung)";
    await Promise.all([
      taoThongBaoAdmin({ loai: "danh_gia_moi", tieu_de: "Đánh giá mới cần phản hồi", noi_dung: `KH#${user.id_khach} đánh giá đơn #${id_don}: ${stars} — "${preview}"`, id_don, id_khach: user.id_khach, id_lien_ket: dg.id_danhgia }),
      taoThongBao({ id_khach: user.id_khach!, tieu_de: "Đánh giá thành công", noi_dung: `Đánh giá ${stars} cho đơn thuê #${id_don} đã được ghi nhận. Cảm ơn bạn đã phản hồi!`, loai: "danh_gia", id_lien_ket: id_don }),
    ]);
    res.status(201).json(dg);
  } catch (err) {
    req.log.error({ err }, "Create danh gia error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.put("/:id/phan-hoi", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  const { phan_hoi } = req.body;
  const user = req.user!;

  try {
    const [updated] = await db.update(DanhGia).set({
      phan_hoi,
      thoi_gian_phan_hoi: new Date(),
    }).where(eq(DanhGia.id_danhgia, id)).returning();
    if (!updated) { res.status(404).json({ error: "Not Found" }); return; }
    // Notify the customer that their review has been replied to
    if (updated.id_khach && phan_hoi) {
      const preview = phan_hoi.length > 80 ? phan_hoi.slice(0, 80) + "..." : phan_hoi;
      await taoThongBao({ id_khach: updated.id_khach, tieu_de: "Đánh giá của bạn đã được phản hồi", noi_dung: `Nhân viên đã phản hồi đánh giá của bạn: "${preview}"`, loai: "danh_gia", id_lien_ket: updated.id_don });
    }
    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "Reply danh gia error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.delete("/:id/phan-hoi", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    const [updated] = await db.update(DanhGia).set({
      phan_hoi: null,
      thoi_gian_phan_hoi: null,
    }).where(eq(DanhGia.id_danhgia, id)).returning();
    if (!updated) { res.status(404).json({ error: "Not Found" }); return; }
    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "Delete reply error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.delete("/:id", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    const [deleted] = await db.delete(DanhGia).where(eq(DanhGia.id_danhgia, id)).returning();
    if (!deleted) { res.status(404).json({ error: "Not Found" }); return; }
    res.json({ ok: true });
  } catch (err) {
    req.log.error({ err }, "Delete danh gia error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/ai-phan-tich", requireStaff, async (req, res) => {
  try {
    const all = await db.select({ DanhGia, ten_khach: KhachHang.ten })
      .from(DanhGia)
      .innerJoin(DonThue, eq(DonThue.id_don, DanhGia.id_don))
      .innerJoin(KhachHang, eq(KhachHang.id_khach, DonThue.id_khach));

    if (all.length === 0) {
      res.json({ result: "Chưa có đánh giá nào để phân tích." });
      return;
    }

    const reviewText = all.map(r => {
      const d = r.DanhGia;
      return `- [${d.so_sao} sao] ${r.ten_khach}: "${d.noi_dung || "(không có nội dung)"}"`;
    }).join("\n");

    const prompt = `Bạn là chuyên gia phân tích dịch vụ cho doanh nghiệp cho thuê xe máy tại Việt Nam. Dưới đây là toàn bộ đánh giá của khách hàng:\n\n${reviewText}\n\nHãy phân tích và tóm tắt:\n1. Điểm mạnh nổi bật (khách hàng hay khen gì)\n2. Điểm yếu cần cải thiện (khách hàng hay phàn nàn gì)\n3. Xu hướng đánh giá (tổng thể tích cực hay tiêu cực)\n4. Đề xuất cải thiện cụ thể (2-3 ý)\n\nViết ngắn gọn, rõ ràng bằng tiếng Việt. Không dùng markdown, không dùng dấu *, **, #, - để định dạng. Chỉ dùng văn bản thuần túy và số thứ tự.`;

    const openai = getOpenAI();
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const stream = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 8192,
      messages: [{ role: "user", content: prompt }],
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        res.write(`data: ${JSON.stringify({ content })}\n\n`);
      }
    }
    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    req.log.error({ err }, "AI analysis error");
    if (!res.headersSent) {
      res.status(500).json({ error: "Internal Error" });
    } else {
      res.write(`data: ${JSON.stringify({ error: "Lỗi phân tích AI" })}\n\n`);
      res.end();
    }
  }
});

export default router;
