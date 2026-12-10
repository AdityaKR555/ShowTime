import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

// Joins class names and resolves Tailwind conflicts (used by every UI component).
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}
