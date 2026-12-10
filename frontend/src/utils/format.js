// Small helpers for showing dates, times and text.

// Event dates are stored as UTC midnight, so format them in UTC to avoid off-by-one days.
export function formatDate(value, options = { day: "numeric", month: "short", year: "numeric" }) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("en-IN", { ...options, timeZone: "UTC" });
}

// Timestamps such as createdAt are real moments in time, so use the local time zone.
export function formatDateTime(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

// "14:30" -> "2:30 PM"
export function formatTime(time) {
  if (!time || !/^\d{2}:\d{2}$/.test(time)) return time || "";
  const [hours, minutes] = time.split(":").map(Number);
  const suffix = hours >= 12 ? "PM" : "AM";
  const hour12 = hours % 12 || 12;
  return `${hour12}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

// ISO date -> value for <input type="date">
export function toDateInputValue(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

// ISO date -> value for <input type="datetime-local"> (local time zone)
export function toDateTimeLocalValue(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

// <input type="datetime-local"> value -> ISO string (or undefined when empty)
export function fromDateTimeLocalValue(value) {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

// "Full Name" -> "full_name" (matches the backend field name rule)
export function toFieldName(label) {
  const name = String(label || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  if (!name) return "";
  return /^[a-z]/.test(name) ? name.slice(0, 40) : `field_${name}`.slice(0, 40);
}

export function getInitials(text) {
  return String(text || "?")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");
}

// Pick black or white text for a given hex background color.
export function getReadableTextColor(hex) {
  const clean = String(hex || "").replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return "#ffffff";
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6 ? "#1c1917" : "#ffffff";
}

export function isLightColor(hex) {
  return getReadableTextColor(hex) === "#1c1917";
}
