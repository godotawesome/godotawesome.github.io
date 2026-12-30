"use client";

import type { ReactNode } from "react";
import { steamLink, type Placement } from "@/lib/own-game";
import { trackEvent } from "@/lib/umami";

type Props = {
  placement: Placement;
  /** Which part was clicked, e.g. "image" or "button". Shown in Umami next to the placement. */
  format: string;
  className?: string;
  label?: string;
  onFollow?: () => void;
  children: ReactNode;
};

/** Steam link that counts left and middle clicks in Umami as fac_click. */
export function OwnGameLink({ placement, format, className, label, onFollow, children }: Props) {
  const follow = () => {
    trackEvent("fac_click", { placement, format });
    // Wait until the browser has opened the link before the caller removes it from the page.
    if (onFollow) window.setTimeout(onFollow, 0);
  };
  return (
    <a
      href={steamLink(placement)}
      target="_blank"
      rel="noopener"
      aria-label={label}
      className={className}
      onClick={follow}
      onAuxClick={(e) => {
        if (e.button === 1) follow();
      }}
    >
      {children}
    </a>
  );
}
