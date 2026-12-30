"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { COOKIE_PANEL_EVENT, readConsent } from "@/components/CookieConsent";
import { BANNER_ID, GAME_NAME, ICON, POPUP_STORAGE_KEY, SHOW_BOTTOM_POPUP, TEXT } from "@/lib/own-game";
import { trackEvent } from "@/lib/umami";
import { OwnGameLink } from "./OwnGameLink";

const PLACEMENT = "bottom_popup";
const DELAY_MS = 8000;
const SCROLL_SHARE = 0.4;
/** Quiet time after the visitor answers the cookie box. */
const AFTER_CONSENT_MS = 5000;
/** The image card needs room. Phones and small windows get the text version. */
const CARD_QUERY = "(min-width: 1024px) and (min-height: 600px)";
/** This page has the banner, so it only gets the text version, after the banner is scrolled past. */
const BANNER_PATH = "/games-made-with-godot";
/** /games/ only redirects to the page above. */
const EXCLUDED_PATHS = ["/games"];

/** On desktop a closed text box may return on the next page. On phones and tablets it waits for the next day. */
const DESKTOP_QUERY = "(min-width: 1024px)";

type View = "waiting" | "card" | "pill" | "closed" | "done";

/** Kept in localStorage. Days are local dates, so "today" ends at the visitor's midnight. */
type Memory = { clicked?: boolean; cardDay?: string; closedDay?: string };

const today = () => new Date().toDateString();

/** null means storage is blocked. Then we cannot remember a "close", so the popup stays away. */
function readMemory(): Memory | null {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(POPUP_STORAGE_KEY) ?? "{}");
    return value && typeof value === "object" ? (value as Memory) : {};
  } catch {
    return null;
  }
}

function remember(change: Memory) {
  try {
    localStorage.setItem(POPUP_STORAGE_KEY, JSON.stringify({ ...readMemory(), ...change }));
  } catch {
    // Storage is blocked or full.
  }
}

/** The page where the box was closed, so a reload of that page does not bring it back. */
function closedHere(path: string): boolean {
  try {
    const closedPath = sessionStorage.getItem(POPUP_STORAGE_KEY);
    if (closedPath === path) return true;
    if (closedPath !== null) sessionStorage.removeItem(POPUP_STORAGE_KEY);
  } catch {
    // Handled by readMemory().
  }
  return false;
}

function mayOpen(path: string): boolean {
  const memory = readMemory();
  if (closedHere(path) || !memory || memory.clicked) return false;
  return window.matchMedia(DESKTOP_QUERY).matches || memory.closedDay !== today();
}

/**
 * Small box for the maintainer's own game, never over the cookie box.
 * Image card: at most once a day. Text box: after a close it returns on the next page on desktop,
 * and the next day on phones. After a click on the Steam link it does not return in this phase.
 */
export function OwnGamePopup() {
  const pathname = usePathname();
  const path = (pathname ?? "").replace(/\/+$/, "");
  const allowed = SHOW_BOTTOM_POPUP && !EXCLUDED_PATHS.includes(path);
  const textOnly = path === BANNER_PATH;
  const [view, setView] = useState<View>("waiting");
  const [consent, setConsent] = useState<"unknown" | "earlier" | "just_now">("unknown");
  const [cookiePanelOpen, setCookiePanelOpen] = useState(false);
  const boxRef = useRef<HTMLElement>(null);
  const moveFocus = useRef(false);

  useEffect(() => {
    if (readConsent()) setConsent("earlier");
    const onConsent = () => setConsent((c) => (c === "unknown" ? "just_now" : c));
    const onPanel = (e: Event) => setCookiePanelOpen((e as CustomEvent<boolean>).detail);
    window.addEventListener("consent-updated", onConsent);
    window.addEventListener(COOKIE_PANEL_EVENT, onPanel);
    return () => {
      window.removeEventListener("consent-updated", onConsent);
      window.removeEventListener(COOKIE_PANEL_EVENT, onPanel);
    };
  }, []);

  // A closed box gets another chance on the next page; mayOpen() decides if it may use it.
  useEffect(() => {
    setView((v) => (v === "closed" ? "waiting" : v));
  }, [path]);

  // Open after a delay or after scrolling, whichever comes first. With a banner on the page: once it is out of view.
  useEffect(() => {
    if (view !== "waiting" || !allowed || consent === "unknown" || cookiePanelOpen || !mayOpen(path)) return;

    const open = () => {
      const cardAllowed = !textOnly && readMemory()?.cardDay !== today();
      const next = cardAllowed && window.matchMedia(CARD_QUERY).matches ? "card" : "pill";
      if (next === "card") remember({ cardDay: today() });
      setView(next);
      trackEvent("fac_view", { placement: PLACEMENT, format: next });
    };
    const banner = textOnly ? document.getElementById(BANNER_ID) : null;
    if (banner) {
      let armed = consent === "earlier";
      const check = () => {
        if (armed && banner.getBoundingClientRect().bottom < 0) open();
      };
      const wait = window.setTimeout(() => {
        armed = true;
        check();
      }, armed ? 0 : AFTER_CONSENT_MS);
      window.addEventListener("scroll", check, { passive: true });
      return () => {
        window.clearTimeout(wait);
        window.removeEventListener("scroll", check);
      };
    }

    const onScroll = () => {
      const room = document.documentElement.scrollHeight - window.innerHeight;
      if (room > 0 && window.scrollY / room >= SCROLL_SHARE) open();
    };

    const justAnswered = consent === "just_now";
    const timer = window.setTimeout(open, justAnswered ? AFTER_CONSENT_MS : DELAY_MS);
    if (!justAnswered) window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
    };
  }, [view, allowed, textOnly, consent, cookiePanelOpen, path]);

  // Shrink the card if the window becomes too small for it, or on the page that has the banner.
  useEffect(() => {
    if (view !== "card") return;
    if (textOnly) {
      setView("pill");
      return;
    }
    const query = window.matchMedia(CARD_QUERY);
    const onChange = () => {
      if (!query.matches) setView("pill");
    };
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, [view, textOnly]);

  const finish = useCallback(() => {
    remember({ clicked: true });
    setView("done");
  }, []);

  const close = useCallback(() => {
    trackEvent("fac_close", { placement: PLACEMENT, format: view });
    remember({ closedDay: today() });
    try {
      sessionStorage.setItem(POPUP_STORAGE_KEY, path);
    } catch {
      // Storage is blocked or full.
    }
    setView("closed");
  }, [view, path]);

  const minimize = () => {
    trackEvent("fac_minimize", { placement: PLACEMENT });
    // Keep keyboard users in place when the button they pressed goes away.
    moveFocus.current = !!boxRef.current?.contains(document.activeElement);
    setView("pill");
  };

  useEffect(() => {
    if (view !== "pill" || !moveFocus.current) return;
    moveFocus.current = false;
    boxRef.current?.querySelector<HTMLElement>("button")?.focus();
  }, [view]);

  const shown = allowed && !cookiePanelOpen && (view === "card" || view === "pill");

  useEffect(() => {
    if (!shown) return;
    const onKey = (e: KeyboardEvent) => {
      // Escape belongs to the search window while that is open.
      if (e.key === "Escape" && !document.querySelector('[aria-modal="true"]')) close();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [shown, close]);

  if (!shown) return null;

  const label = `${GAME_NAME}, a game by the author of this site`;

  if (view === "card") {
    return (
      <aside
        ref={boxRef}
        aria-label={label}
        className="own-game-in fixed inset-x-0 bottom-0 z-40 mx-auto w-[400px] rounded-t-xl border border-b-0 border-black/10 bg-white px-2 pt-2 shadow-[0_-6px_28px_rgba(0,0,0,0.18)] print:hidden"
      >
        <button
          type="button"
          onClick={minimize}
          aria-label="Make this box smaller"
          className="absolute -top-8 left-1/2 flex h-8 w-14 -translate-x-1/2 items-center justify-center rounded-t-lg border border-b-0 border-black/10 bg-white text-black/65 hover:text-primary"
        >
          <svg viewBox="0 0 20 20" aria-hidden className="h-5 w-5 fill-none stroke-current stroke-2">
            <path d="m4 7 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <OwnGameLink placement={PLACEMENT} format="card" onFollow={finish} className="block text-black/70 no-underline">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={TEXT.popupImage.src}
            width={TEXT.popupImage.width}
            height={TEXT.popupImage.height}
            alt={TEXT.popupImageAlt}
            className="h-auto w-full rounded-lg bg-[#2b1f2f]"
          />
          <span className="flex items-center justify-center gap-3 px-1 py-2.5 text-[13px]">
            {TEXT.popupText}
            {TEXT.popupButton && (
              <span className="whitespace-nowrap rounded-full bg-primary px-3 py-1.5 font-semibold text-white">
                {TEXT.button}
              </span>
            )}
          </span>
        </OwnGameLink>
      </aside>
    );
  }

  return (
    <aside
      ref={boxRef}
      aria-label={label}
      className="own-game-in fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-40 flex max-w-[calc(100vw-2rem)] items-center rounded-2xl border border-black/10 bg-white pl-1 pr-4 shadow-[0_3px_14px_rgba(0,0,0,0.2)] print:hidden"
    >
      <button
        type="button"
        onClick={close}
        aria-label="Close"
        className="flex h-12 w-11 shrink-0 items-center justify-center text-black/65 hover:text-primary"
      >
        <svg viewBox="0 0 20 20" aria-hidden className="h-[18px] w-[18px] fill-none stroke-current stroke-2">
          <path d="M5 5l10 10M15 5 5 15" strokeLinecap="round" />
        </svg>
      </button>
      <OwnGameLink
        placement={PLACEMENT}
        format="pill"
        onFollow={finish}
        className="flex min-h-12 items-center gap-2.5 text-sm font-semibold no-underline"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={ICON.src} width={26} height={26} alt="" className="shrink-0 rounded" />
        <span className="flex flex-wrap items-baseline gap-x-2 leading-tight">
          {TEXT.pillLink}
          <span className="text-xs font-normal text-black/55">{TEXT.pillNote}</span>
        </span>
      </OwnGameLink>
    </aside>
  );
}
