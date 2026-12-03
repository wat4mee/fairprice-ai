import type { NavTab } from "./i18n/translations";

export const REGULATOR_BASE = "/regulator";

export interface AppRoute {
  tab: NavTab;
  caseId: string | null;
  senderId: string | null;
  productId: string | null;
}

const TAB_SEGMENTS: Record<NavTab, string> = {
  cases: "cases",
  messages: "messages",
  overview: "overview",
  commissions: "commissions",
  stores: "stores",
  ai_quality: "ai-quality",
};

export function parseRoute(pathname: string): AppRoute {
  let trimmed = pathname || "/";
  if (trimmed === REGULATOR_BASE || trimmed === `${REGULATOR_BASE}/`) {
    return { tab: "cases", caseId: null, senderId: null, productId: null };
  }
  if (trimmed.startsWith(`${REGULATOR_BASE}/`)) {
    trimmed = trimmed.slice(REGULATOR_BASE.length);
  }

  const parts = trimmed.split("/").filter(Boolean);
  if (parts.length === 0) {
    return { tab: "cases", caseId: null, senderId: null, productId: null };
  }

  const head = parts[0];
  if (head === "cases") {
    const caseId = parts[1] ? decodeURIComponent(parts[1]) : null;
    return { tab: "cases", caseId, senderId: null, productId: null };
  }
  if (head === "products" && parts[1]) {
    const productId = decodeURIComponent(parts[1]);
    return { tab: "cases", caseId: null, senderId: null, productId };
  }
  if (head === "messages") {
    const senderId = parts[1] ? decodeURIComponent(parts[1]) : null;
    return { tab: "messages", caseId: null, senderId, productId: null };
  }
  if (head === "overview") return { tab: "overview", caseId: null, senderId: null, productId: null };
  if (head === "commissions") return { tab: "commissions", caseId: null, senderId: null, productId: null };
  if (head === "stores") return { tab: "stores", caseId: null, senderId: null, productId: null };
  if (head === "ai-quality" || head === "ai_quality") {
    return { tab: "ai_quality", caseId: null, senderId: null, productId: null };
  }

  return { tab: "cases", caseId: null, senderId: null, productId: null };
}

export function buildRoutePath(
  tab: NavTab,
  paramId?: string | null,
  productId?: string | null,
): string {
  if (tab === "cases" && productId) {
    return `${REGULATOR_BASE}/products/${encodeURIComponent(productId)}`;
  }
  if (tab === "cases") {
    if (paramId) {
      return `${REGULATOR_BASE}/cases/${encodeURIComponent(paramId)}`;
    }
    return `${REGULATOR_BASE}/`;
  }
  if (tab === "messages") {
    if (paramId) {
      return `${REGULATOR_BASE}/messages/${encodeURIComponent(paramId)}`;
    }
    return `${REGULATOR_BASE}/messages`;
  }
  return `${REGULATOR_BASE}/${TAB_SEGMENTS[tab]}`;
}

export function pushAppRoute(
  tab: NavTab,
  paramId?: string | null,
  productId?: string | null,
): void {
  if (typeof window === "undefined") return;
  const targetPath = buildRoutePath(tab, paramId, productId);
  const currentSearch = window.location.search || "";
  const nextUrl = `${targetPath}${currentSearch}`;
  if (window.location.pathname !== targetPath) {
    window.history.pushState(
      { tab, paramId: paramId ?? null, productId: productId ?? null },
      "",
      nextUrl,
    );
  }
}
