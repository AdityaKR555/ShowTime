// Section types the backend accepts, with the fields each one edits.
// The backend stores `content` as free-form JSON, so this file defines our own simple shape.
export const SECTION_TYPES = [
  { type: "hero", label: "Hero", fields: [{ key: "subtitle", label: "Subtitle", multiline: false }, { key: "buttonText", label: "Button text", multiline: false }] },
  { type: "about", label: "About", fields: [{ key: "description", label: "Description", multiline: true }] },
  {
    type: "highlights",
    label: "Highlights",
    list: { itemLabel: "highlight", fields: [{ key: "title", label: "Title" }, { key: "description", label: "Description" }] },
  },
  {
    type: "schedule",
    label: "Schedule",
    list: { itemLabel: "session", fields: [{ key: "time", label: "Time" }, { key: "title", label: "Title" }, { key: "description", label: "Description" }] },
  },
  {
    type: "speakers",
    label: "Speakers",
    list: { itemLabel: "speaker", fields: [{ key: "name", label: "Name" }, { key: "role", label: "Role" }] },
  },
  { type: "sponsors", label: "Sponsors", list: { itemLabel: "sponsor", fields: [{ key: "name", label: "Name" }] } },
  { type: "venue", label: "Venue", fields: [{ key: "address", label: "Address", multiline: false }, { key: "notes", label: "Directions or notes", multiline: true }] },
  {
    type: "faq",
    label: "FAQ",
    list: { itemLabel: "question", fields: [{ key: "question", label: "Question" }, { key: "answer", label: "Answer" }] },
  },
  {
    type: "contact",
    label: "Contact",
    fields: [{ key: "message", label: "Message", multiline: true }, { key: "email", label: "Email" }, { key: "phone", label: "Phone" }],
  },
];

// Templates the backend accepts.
export const TEMPLATES = [
  { value: "modern", label: "Modern", description: "Soft cards and a colored banner strip." },
  { value: "minimal", label: "Minimal", description: "Clean and quiet with a thin top line." },
  { value: "bold", label: "Bold", description: "Big uppercase headings and strong accents." },
  { value: "classic", label: "Classic", description: "Serif headings and a formal, editorial feel." },
];

// Turns a video link into something we can show: a YouTube/Vimeo embed, a direct file, or a plain link.
export function getVideoEmbed(url) {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "");
    if (host === "youtu.be") return { kind: "iframe", src: `https://www.youtube.com/embed/${parsed.pathname.slice(1)}` };
    if (host === "youtube.com" || host === "m.youtube.com") {
      const id = parsed.searchParams.get("v") || (parsed.pathname.startsWith("/embed/") ? parsed.pathname.split("/")[2] : "");
      if (id) return { kind: "iframe", src: `https://www.youtube.com/embed/${id}` };
    }
    if (host === "vimeo.com") {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      if (/^\d+$/.test(id || "")) return { kind: "iframe", src: `https://player.vimeo.com/video/${id}` };
    }
    if (/\.(mp4|webm|ogg)$/i.test(parsed.pathname)) return { kind: "video", src: url };
    return { kind: "link", src: url };
  } catch {
    return null;
  }
}

export const getSectionConfig = (type) => SECTION_TYPES.find((item) => item.type === type);

export const DEFAULT_TITLES = {
  hero: "Welcome to our event",
  about: "About the event",
  highlights: "Highlights",
  schedule: "Schedule",
  speakers: "Speakers",
  sponsors: "Sponsors",
  venue: "Venue",
  faq: "Frequently asked questions",
  contact: "Contact us",
};

// Fonts the backend allows.
export const FONTS = ["Inter", "Roboto", "Poppins", "Montserrat", "Lato", "Open Sans", "Playfair Display"];

// Warm, neutral color presets (the backend accepts any hex color).
export const COLOR_PRESETS = ["#2F5D4B", "#B4532A", "#A16207", "#1C1917", "#9F1239", "#4D7C0F"];

export function loadGoogleFont(fontFamily) {
  if (!fontFamily) return;
  const id = `font-${fontFamily.replace(/\s+/g, "-")}`;
  if (document.getElementById(id)) return;
  const link = document.createElement("link");
  link.id = id;
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(fontFamily).replace(/%20/g, "+")}:wght@400;500;600;700&display=swap`;
  document.head.appendChild(link);
}

export function makeEmptySection(type, order) {
  const config = getSectionConfig(type);
  const content = {};
  if (config?.list) content.items = [];
  return { type, title: DEFAULT_TITLES[type] || "", content, order, isVisible: true };
}
