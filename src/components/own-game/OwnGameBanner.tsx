"use client";

import { useEffect, useRef } from "react";
import { BANNER_ID, BANNER_IMAGE, BANNER_LABEL, GAME_NAME, SHOW_TABLE_BANNER, TEXT } from "@/lib/own-game";
import { trackEvent } from "@/lib/umami";
import { OwnGameLink } from "./OwnGameLink";

/** Card for the maintainer's own game, above the table on /games-made-with-godot/. */
export function OwnGameBanner() {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        trackEvent("fac_view", { placement: "games_table" });
      },
      { threshold: 0.5 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  if (!SHOW_TABLE_BANNER) return null;

  return (
    <aside
      ref={ref}
      id={BANNER_ID}
      aria-label={`${GAME_NAME}, a game by the author of this site`}
      className="mb-5 flex flex-col gap-3 rounded-xl border border-black/[0.08] bg-white p-3.5 shadow-sm md:flex-row md:items-center md:gap-5"
    >
      <OwnGameLink placement="games_table" format="image" label={`${GAME_NAME} on Steam`} className="block shrink-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={BANNER_IMAGE.src}
          width={BANNER_IMAGE.width}
          height={BANNER_IMAGE.height}
          alt=""
          className="h-auto w-full rounded-lg md:w-[280px]"
        />
      </OwnGameLink>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold text-black/55">{BANNER_LABEL}</p>
        <p className="mt-0.5 text-lg font-bold text-black/85">{GAME_NAME}</p>
        <p className="mt-1 max-w-[62ch] text-sm leading-relaxed text-black/70">{TEXT.bannerText}</p>
      </div>
      <OwnGameLink
        placement="games_table"
        format="button"
        className="shrink-0 whitespace-nowrap rounded-full bg-primary px-5 py-2.5 text-center text-sm font-semibold text-white no-underline hover:bg-primary-hover hover:text-white md:mr-2"
      >
        {TEXT.button}
      </OwnGameLink>
    </aside>
  );
}
