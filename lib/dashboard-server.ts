// Server-only: the company dashboard from the backend, with the session cookie.
import { unstable_rethrow } from "next/navigation";
import { backendGet } from "./auth";
import type { Dashboard, DashboardPeriod } from "./dashboard-types";

export type DashboardResult = { ok: true; data: Dashboard } | { ok: false; status: number };

/** GET /api/reports/dashboard: the period that holds `date` (everyone; `members` only for the owner). */
export async function getDashboard(period: DashboardPeriod, date: string): Promise<DashboardResult> {
  const path = `/reports/dashboard?period=${period}&date=${date}`;
  try {
    const res = await backendGet(path);
    if (!res.ok) {
      if (res.status >= 500) console.error(`[dashboard] ${path} failed: ${res.status}`);
      return { ok: false, status: res.status };
    }
    return { ok: true, data: (await res.json()) as Dashboard };
  } catch (err) {
    // Let Next.js internal signals (dynamic rendering, redirect) through.
    unstable_rethrow(err);
    console.error(`[dashboard] ${path} failed:`, err);
    return { ok: false, status: 0 };
  }
}
