import { pgTable, serial, integer, text, pgEnum, date, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { NhanVien } from "./nhanvien";
import { BaoTri } from "./baotri";
import { DonThue } from "./donthue";
import { Xe } from "./xe";
import { PhuKien } from "./phukien";

export const congViecLoaiEnum = pgEnum("cong_viec_loai", [
  "ban_giao",
  "thu_hoi",
  "bao_tri",
  "khac",
]);

export const congViecTrangThaiEnum = pgEnum("cong_viec_trang_thai", [
  "chua_bat_dau",
  "dang_thuc_hien",
  "hoan_thanh",
  "qua_han",
  "huy",
]);

export const CongViec = pgTable("CongViec", {
  id_congviec: serial("id_congviec").primaryKey(),
  id_nhanvien: integer("id_nhanvien").references(() => NhanVien.id_nhanvien),
  id_baotri: integer("id_baotri").references(() => BaoTri.id_baotri),
  id_don: integer("id_don").references(() => DonThue.id_don),
  id_xe: integer("id_xe").references(() => Xe.id_xe),
  id_phukien: integer("id_phukien").references(() => PhuKien.id_phukien),
  loai: congViecLoaiEnum("loai"),
  mo_ta: text("mo_ta"),
  ngay_bat_dau: timestamp("ngay_bat_dau"),
  ngay_ket_thuc: timestamp("ngay_ket_thuc"),
  trang_thai: congViecTrangThaiEnum("trang_thai").notNull().default("chua_bat_dau"),
  ngay_cong_viec: date("ngay_cong_viec"),
  is_completed: boolean("is_completed").notNull().default(false),
});

export const insertCongViecSchema = createInsertSchema(CongViec).omit({ id_congviec: true });
export type InsertCongViec = z.infer<typeof insertCongViecSchema>;
export type CongViecType = typeof CongViec.$inferSelect;
