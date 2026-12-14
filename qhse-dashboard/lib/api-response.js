import { NextResponse } from "next/server";
import { ApiError } from "@/lib/auth";

export function handleApiRoute(handler) {
  return async function routeWrapper(request, context) {
    try {
      return await handler(request, context);
    } catch (error) {
      if (error instanceof ApiError) {
        const body = { error: error.message };
        if (error.code) body.code = error.code;
        if (error.usage) body.usage = error.usage;
        return NextResponse.json(body, { status: error.status });
      }

      if (error?.code === "ER_DUP_ENTRY") {
        return NextResponse.json(
          { error: "Data duplikat sudah ada di database.", code: error.code },
          { status: 409 }
        );
      }

      if (
        error?.code === "ER_ROW_IS_REFERENCED_2" ||
        error?.code === "ER_NO_REFERENCED_ROW_2"
      ) {
        return NextResponse.json(
          {
            error:
              "Operasi gagal karena relasi data (foreign key) tidak terpenuhi atau masih digunakan.",
            code: error.code,
          },
          { status: 409 }
        );
      }

      console.error("[API ERROR]", error);
      return NextResponse.json(
        { error: error?.message || "Terjadi kesalahan pada server." },
        { status: 500 }
      );
    }
  };
}

export function mapKapalRelation(row) {
  if (!row || !row.kapal_id) return null;
  if (!row.kapal_nama && !row.kapal_kode) return null;
  return {
    id: row.kapal_id,
    kode_kapal: row.kapal_kode || "",
    nama_kapal: row.kapal_nama || "",
  };
}

export function formatRowWithKapal(row) {
  if (!row) return row;
  const rest = { ...row };
  delete rest.kapal_kode;
  delete rest.kapal_nama;
  return {
    ...rest,
    ms_kapal: mapKapalRelation(row),
  };
}

export function toMysqlDatetime(value) {
  if (!value) return null;
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
    return `${value.trim()} 00:00:00`;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 23).replace("T", " ");
}

export const FIXED_MANHOURS_DAYS = 31;

// Pengganti PostgreSQL trigger `trg_calculate_manhours` karena TiDB tidak mendukung trigger.
export function computeManhoursFields(body) {
  const avgCrews = Number(body.avg_no_of_crews ?? 0);
  const allowancePercent =
    body.allowance_percent === null || body.allowance_percent === undefined
      ? 5
      : Number(body.allowance_percent);
  const multiplier = allowancePercent === 5 ? 1.05 : 1 + allowancePercent / 100;
  const manhours = Math.round(avgCrews * 24 * FIXED_MANHOURS_DAYS * multiplier);
  return {
    avgCrews,
    allowancePercent,
    daysInMonth: FIXED_MANHOURS_DAYS,
    manhours,
  };
}
