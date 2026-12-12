import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Menggabungkan nama kelas Tailwind secara aman tanpa konflik utilitas.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
