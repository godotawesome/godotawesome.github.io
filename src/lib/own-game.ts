// Promotion of the maintainer's own game, Fake AI Company. This is the only file to edit.
//
// Launch day: change PHASE to "launch". That switches the texts, the images and utm_campaign,
// and shows the popup once more to people who closed it before (the storage key includes the phase).
// It never switches by date, because the release hour can move.

type Phase = "page_launch" | "launch";

export const PHASE = "page_launch" as Phase;

/** Turn each placement on or off. */
export const SHOW_TABLE_BANNER = true;
export const SHOW_BOTTOM_POPUP = true;

export type Placement = "games_table" | "bottom_popup";

type PromoImage = { src: string; width: number; height: number };

const DIR = "/assets/images/fake-ai-company";
const HEADER: PromoImage = { src: `${DIR}/header.webp`, width: 800, height: 374 };
const WISHLIST: PromoImage = { src: `${DIR}/wishlist.webp`, width: 800, height: 418 };

export const ICON: PromoImage = { src: `${DIR}/icon.webp`, width: 64, height: 64 };

export const GAME_NAME = "Fake AI Company";

const COPY = {
  page_launch: {
    button: "Wishlist on Steam",
    bannerText:
      "I run GodotAwesome, and this is my own Godot game: an idle office that runs in the corner of your desktop. Coming to Steam in January 2027.",
    popupImage: WISHLIST,
    popupImageAlt: "Fake AI Company. Wishlist on Steam",
    popupText: "My own game, made with Godot. Out in January.",
    /** The wishlist image already has a button drawn on it, so no second one is needed. */
    popupButton: false,
    pillLink: "Wishlist my Godot game",
    pillNote: "Out in January",
  },
  launch: {
    button: "Out now on Steam",
    bannerText:
      "I run GodotAwesome, and this is my own Godot game: an idle office that runs in the corner of your desktop. Out now on Steam.",
    popupImage: HEADER,
    popupImageAlt: "Fake AI Company",
    popupText: "My own game, made with Godot.",
    popupButton: true,
    pillLink: "Play my Godot game",
    pillNote: "Out now on Steam",
  },
} as const;

export const TEXT = COPY[PHASE];
/** The popup looks for this id, so it waits until the banner has scrolled out of view. */
export const BANNER_ID = "own-game-banner";
export const BANNER_IMAGE = HEADER;
export const BANNER_LABEL = "Made by the author of this site";

/** Do not pass this through withUtm() in games.ts: it would add a second utm_source. */
export function steamLink(placement: Placement): string {
  return `https://store.steampowered.com/app/5903550/?utm_source=godotawesome&utm_medium=banner&utm_campaign=${PHASE}&utm_content=${placement}`;
}

/** localStorage: clicked, and the days it was shown or closed. sessionStorage: the page where it was closed. */
export const POPUP_STORAGE_KEY = `godotawesome_own_game_popup_${PHASE}`;
