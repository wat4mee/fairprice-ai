import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import type { DemoNotice } from "../api/types";
import { formatNoticeToastMessage } from "../components/NoticeToast";
import { TRANSLATIONS } from "../i18n/translations";

function makeBasePayload(notices: DemoNotice[]) {
  const product = {
    id: "yog",
    name: "Kungaboqar yog'i",
    pack: "1 l",
    unit: "l",
    qty: 1,
    category: "Yog'",
    offers: [
      {
        store_id: "s_1",
        store_name: "Anor Savdo",
        price: 18000,
        old_price: null,
        unit_price: 18000,
        unit: "l",
        badge: "OK",
        flags: [],
        verdict: { status: "NORMAL" },
        history: [
          { ts: "2026-12-01T12:00:00Z", price: 18000 },
          { ts: "2026-12-02T12:00:00Z", price: 18000 },
        ],
      },
    ],
  };

  return {
    meta: {
      source: "demo",
      now: "2026-12-02T12:00:00Z",
      history_days: 30,
      stores: [{ id: "s_1", name: "Anor Savdo" }],
      marketplaces: [{ id: "m_1", name: "Uzum Market" }],
    },
    violations: [
      {
        id: "v_1",
        kind: "FAKE_DISCOUNT",
        severity: "FACT",
        store_id: "s_1",
        store_name: "Anor Savdo",
        product_id: "yog",
        product_name: "Kungaboqar yog'i",
        summary_uz: "Anor Savdo: chegirma",
        evidence: { pre_discount_min: 17000, claimed_old_price: 22000 },
      },
    ],
    products: [product],
    notices,
    commissions: {
      source: "demo",
      marketplaces: [{ id: "m_1", name: "Uzum Market" }],
      history: { m_1: [{ at: "2026-12-01T12:00:00Z", rate: 11 }] },
      notices: notices.filter((n) => n.kind === "COMMISSION"),
    },
    index: { score: 90, offers: 10, clean_offers: 9, formula: "f" },
    product,
  };
}

function setVisibility(state: DocumentVisibilityState) {
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    get: () => state,
  });
  document.dispatchEvent(new Event("visibilitychange"));
}

async function flushMicrotasks() {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
  });
}

describe("Inspector notification bell, 10s polling & polite toast (#2)", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem("lang", "uz");
    window.history.replaceState({}, "", "/regulator/");
    vi.useFakeTimers();
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => "visible",
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("shows bell unread counter without initial toast, polls every 10s when visible, avoids duplicates, and preserves unread on transient failure", async () => {
    const initialNotice: DemoNotice = {
      id: "n_1",
      kind: "PRICE",
      store_id: "s_1",
      store_name: "Anor Savdo",
      sender_type: "seller",
      product_id: "yog",
      product_name: "Kungaboqar yog'i",
      old: 18000,
      new: 19500,
      unit: "so'm",
      reason: "Xarid narxi",
      submitted_at: "2026-12-02T10:00:00Z",
      effective_at: "2026-12-05T10:00:00Z",
      status: "PENDING",
      hours_left: 70,
    };

    const commissionNotice: DemoNotice = {
      id: "n_comm_2",
      kind: "COMMISSION",
      store_id: "m_1",
      store_name: "Uzum Market",
      sender_type: "marketplace",
      product_id: null,
      product_name: null,
      old: 11,
      new: 13.5,
      unit: "%",
      reason: "Tarif yangilanishi",
      submitted_at: "2026-12-02T11:00:00Z",
      effective_at: "2026-12-05T11:00:00Z",
      status: "PENDING",
      hours_left: 71,
    };

    const base = makeBasePayload([initialNotice]);
    let noticesResponse: DemoNotice[] | "ERROR" = [initialNotice];
    let noticesFetchCount = 0;

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url === "/demo/meta") return Response.json(base.meta);
        if (url === "/demo/violations") return Response.json(base.violations);
        if (url === "/demo/products") return Response.json(base.products);
        if (url === "/demo/products/yog") return Response.json(base.product);
        if (url === "/demo/commissions") return Response.json(base.commissions);
        if (url === "/demo/index") return Response.json(base.index);
        if (url === "/demo/notices") {
          noticesFetchCount += 1;
          if (noticesResponse === "ERROR") {
            return new Response(JSON.stringify({ detail: "Temporary 503" }), { status: 503 });
          }
          return Response.json(noticesResponse);
        }
        return Response.json({ offers: [] });
      }),
    );

    const rendered = render(<App />);
    await flushMicrotasks();

    // Initial load: bell badge is 1, polite region is empty (no toast on initial load)
    const bell = screen.getByRole("button", { name: /Xabarlar, o‘qilmagan: 1/i });
    expect(bell).toBeInTheDocument();
    expect(bell.querySelector(".fp-notif-badge")?.textContent).toBe("1");
    const liveRegion = document.querySelector('.fp-toast-region[aria-live="polite"]')!;
    expect(liveRegion).not.toBeNull();
    expect(liveRegion.textContent).toBe("");
    expect(noticesFetchCount).toBe(1);

    // Next 10s poll returns a new commission notice (11 -> 13.5)
    noticesResponse = [commissionNotice, initialNotice];
    await act(async () => {
      vi.advanceTimersByTime(10_000);
    });
    await flushMicrotasks();

    expect(noticesFetchCount).toBe(2);
    expect(screen.getByRole("button", { name: /Xabarlar, o‘qilmagan: 2/i })).toBeInTheDocument();
    expect(liveRegion.textContent).toContain("Yangi xabarnoma: Uzum Market — komissiya 11% → 13,5%");

    // Repeated poll with same list must NOT duplicate toast after dismissal
    fireEvent.click(screen.getByRole("button", { name: TRANSLATIONS.uz.notifications.dismissLabel }));
    expect(liveRegion.textContent).toBe("");

    await act(async () => {
      vi.advanceTimersByTime(10_000);
    });
    await flushMicrotasks();
    expect(noticesFetchCount).toBe(3);
    expect(liveRegion.textContent).toBe("");

    // Transient failure must NOT clear existing unread count of 2
    noticesResponse = "ERROR";
    await act(async () => {
      vi.advanceTimersByTime(10_000);
    });
    await flushMicrotasks();
    expect(noticesFetchCount).toBe(4);
    expect(screen.getByRole("button", { name: /Xabarlar, o‘qilmagan: 2/i })).toBeInTheDocument();

    // Pause when hidden
    noticesResponse = [commissionNotice, initialNotice];
    setVisibility("hidden");
    await act(async () => {
      vi.advanceTimersByTime(30_000);
    });
    await flushMicrotasks();
    expect(noticesFetchCount).toBe(4);

    // Resume on visible -> triggers immediate poll and resumes 10s schedule
    setVisibility("visible");
    await flushMicrotasks();
    expect(noticesFetchCount).toBe(5);

    // Clicking bell opens Xabarlar tab & READ_NOTICES_KEY reduces unread count
    fireEvent.click(screen.getByRole("button", { name: /Xabarlar, o‘qilmagan: 2/i }));
    expect(screen.getByRole("tab", { name: /Xabarlar/i })).toHaveAttribute("aria-selected", "true");

    // Unmount cleans up interval
    rendered.unmount();
    await act(async () => {
      vi.advanceTimersByTime(30_000);
    });
    expect(noticesFetchCount).toBe(5);
  });

  it("notifies once about a new case and marks it read when opened", async () => {
    const base = makeBasePayload([]);
    const fresh = { ...base.violations[0], id: "v_fresh" };
    let violations = base.violations;
    let calls = 0;

    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
      switch (String(input)) {
        case "/demo/meta": return Response.json(base.meta);
        case "/demo/violations": calls += 1; return Response.json(violations);
        case "/demo/products": return Response.json(base.products);
        case "/demo/products/yog": return Response.json(base.product);
        case "/demo/commissions": return Response.json(base.commissions);
        case "/demo/index": return Response.json(base.index);
        case "/demo/notices": return Response.json(base.notices);
        default: return Response.json({ offers: [] });
      }
    }));

    render(<App />);
    await flushMicrotasks();
    const region = document.querySelector('.fp-toast-region[aria-live="polite"]')!;
    expect(region.textContent).toBe("");
    expect(calls).toBe(1);

    violations = [...base.violations, fresh];
    setVisibility("hidden");
    await act(async () => vi.advanceTimersByTime(20_000));
    expect(calls).toBe(1);
    setVisibility("visible");
    await flushMicrotasks();
    expect(calls).toBe(2);
    expect(region.textContent).toContain("Yangi tekshiruv signali: Anor Savdo");
    expect(screen.getByRole("button", { name: /Xabarlar, o‘qilmagan: 1/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Yangi tekshiruv signali/i }));
    expect(window.location.pathname).toBe("/regulator/cases/v_fresh");
    expect(window.localStorage.getItem("fairprice.inspector.readNotices")).toContain("violation:v_fresh");
    expect(screen.getByRole("button", { name: /^Xabarlar$/i })).toBeInTheDocument();

    await act(async () => vi.advanceTimersByTime(10_000));
    await flushMicrotasks();
    expect(calls).toBe(3);
    expect(region.textContent).toBe("");
  });

  it("prevents concurrent /demo/notices requests and clicking toast opens Xabarlar with READ_NOTICES_KEY preserved", async () => {
    window.localStorage.setItem("fairprice.inspector.readNotices", JSON.stringify(["n_seen"]));

    const readNotice: DemoNotice = {
      id: "n_seen",
      kind: "PRICE",
      store_id: "s_1",
      store_name: "Anor Savdo",
      product_id: null,
      product_name: null,
      old: 10000,
      new: 11000,
      unit: "so'm",
      reason: "Old",
      submitted_at: "2026-12-01T10:00:00Z",
      effective_at: "2026-12-04T10:00:00Z",
      status: "PENDING",
      hours_left: 48,
    };

    const incomingNotice: DemoNotice = {
      id: "n_fresh",
      kind: "COMMISSION",
      store_id: "m_1",
      store_name: "Uzum Market",
      sender_type: "marketplace",
      product_id: null,
      product_name: null,
      old: 11,
      new: 13.5,
      unit: "%",
      reason: "Increase",
      submitted_at: "2026-12-02T10:00:00Z",
      effective_at: "2026-12-05T10:00:00Z",
      status: "PENDING",
      hours_left: 70,
    };

    const base = makeBasePayload([readNotice]);
    let slowResolve!: (res: Response) => void;
    let pollCall = 0;

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url === "/demo/meta") return Response.json(base.meta);
        if (url === "/demo/violations") return Response.json(base.violations);
        if (url === "/demo/products") return Response.json(base.products);
        if (url === "/demo/products/yog") return Response.json(base.product);
        if (url === "/demo/commissions") return Response.json(base.commissions);
        if (url === "/demo/index") return Response.json(base.index);
        if (url === "/demo/notices") {
          pollCall += 1;
          if (pollCall === 1) return Response.json([readNotice]);
          return await new Promise<Response>((resolve) => {
            slowResolve = resolve;
          });
        }
        return Response.json({ offers: [] });
      }),
    );

    render(<App />);
    await flushMicrotasks();

    // n_seen was already in READ_NOTICES_KEY -> unread count is 0
    expect(screen.getByRole("button", { name: "Xabarlar" }).querySelector(".fp-notif-badge")).toBeNull();

    // First poll starts and hangs
    await act(async () => {
      vi.advanceTimersByTime(10_000);
    });
    expect(pollCall).toBe(2);

    // Next 10s tick while first poll is still in flight must NOT start a concurrent request
    await act(async () => {
      vi.advanceTimersByTime(10_000);
    });
    expect(pollCall).toBe(2);

    // Resolve poll with incoming notice -> toast appears and opens Xabarlar on click
    await act(async () => {
      slowResolve(Response.json([incomingNotice, readNotice]));
      await Promise.resolve();
      await Promise.resolve();
    });

    const toastBtn = screen.getByRole("button", {
      name: /Yangi xabarnoma: Uzum Market — komissiya 11% → 13,5%/i,
    });
    fireEvent.click(toastBtn);
    expect(screen.getByRole("tab", { name: /Xabarlar/i })).toHaveAttribute("aria-selected", "true");
    expect(
      JSON.parse(window.localStorage.getItem("fairprice.inspector.readNotices") || "[]"),
    ).toContain("n_seen");
  });

  it("formats commission, price, and violation event toasts in uz, ru, and en without fabricating numbers", () => {
    const comm: DemoNotice = {
      id: "n_c",
      kind: "COMMISSION",
      store_id: "m_1",
      store_name: "Uzum Market",
      product_id: null,
      product_name: null,
      old: 11,
      new: 13.5,
      unit: "%",
      reason: "Tariff",
      submitted_at: "",
      effective_at: "",
      status: "PENDING",
      hours_left: null,
    };
    expect(formatNoticeToastMessage(comm, null, "uz", TRANSLATIONS.uz)).toBe(
      "Yangi xabarnoma: Uzum Market — komissiya 11% → 13,5%",
    );
    expect(formatNoticeToastMessage(comm, null, "ru", TRANSLATIONS.ru)).toBe(
      "Новое уведомление: Uzum Market — комиссия 11% → 13,5%",
    );
    expect(formatNoticeToastMessage(comm, null, "en", TRANSLATIONS.en)).toBe(
      "New notice: Uzum Market — commission 11% → 13.5%",
    );

    const violationEvent = {
      id: "ev_1",
      kind: "FAKE_DISCOUNT",
      store_id: "s_1",
      store_name: "Anor Savdo",
      product_id: "yog",
      product_name: "Kungaboqar yog'i",
      unit: "",
      reason: "Flagged",
      submitted_at: "",
      effective_at: "",
      status: "SIGNAL",
      hours_left: null,
    } as unknown as DemoNotice;

    expect(formatNoticeToastMessage(violationEvent, null, "ru", TRANSLATIONS.ru)).toBe(
      `Новое уведомление: Anor Savdo — ${TRANSLATIONS.ru.caseKinds.FAKE_DISCOUNT.title}`,
    );
  });
});
