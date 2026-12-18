import type { CategoryItem, BudgetRange } from "../types";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, currency = "INR"): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(
  date: string | number | Date,
  options: Intl.DateTimeFormatOptions = {}
): string {
  if (!date) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...options,
  }).format(new Date(date));
}

export function formatRelativeTime(date: string | number | Date): string {
  if (!date) return "Recently";
  const now = new Date();
  const diff = now.getTime() - new Date(date).getTime();
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 7) return formatDate(date);
  if (days > 1) return `${days} days ago`;
  if (days === 1) return "Yesterday";
  if (hours > 1) return `${hours} hours ago`;
  if (hours === 1) return "1 hour ago";
  if (minutes > 1) return `${minutes} minutes ago`;
  return "Just now";
}

export function truncate(str = "", n = 100): string {
  return str.length > n ? `${str.slice(0, n)}...` : str;
}

export function getInitials(name = ""): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();
}

export function slugify(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export const CATEGORY_COVERS: Record<string, string> = {
  Design:
    "https://images.unsplash.com/photo-1561070791-2526d30994b5?auto=format&fit=crop&w=800&q=80",
  Coding:
    "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=800&q=80",
  Writing:
    "https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=800&q=80",
  Editing:
    "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fit=crop&w=800&q=80",
  "Video Editing":
    "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fit=crop&w=800&q=80",
  "Data Entry":
    "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=800&q=80",
  Tutoring:
    "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=800&q=80",
  Marketing:
    "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=800&q=80",
};

export function getCategoryCover(category: string): string {
  return (
    CATEGORY_COVERS[category] ??
    "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=800&q=80"
  );
}

export const GIG_CATEGORIES: CategoryItem[] = [
  { label: "Design", value: "design", color: "purple", emoji: "Palette" },
  { label: "Coding", value: "coding", color: "blue", emoji: "Code2" },
  { label: "Writing", value: "writing", color: "green", emoji: "PenTool" },
  { label: "Video Editing", value: "video-editing", color: "red", emoji: "Video" },
  { label: "Tutoring", value: "tutoring", color: "teal", emoji: "GraduationCap" },
  { label: "Social Media", value: "marketing", color: "orange", emoji: "Megaphone" },
  { label: "Data Entry", value: "data-entry", color: "yellow", emoji: "Database" },
];

export const BUDGET_RANGES: BudgetRange[] = [
  { label: "₹100 – ₹500", min: 100, max: 500 },
  { label: "₹500 – ₹1,000", min: 500, max: 1000 },
  { label: "₹1,000 – ₹5,000", min: 1000, max: 5000 },
  { label: "₹5,000+", min: 5000, max: null },
];

export const EXPERIENCE_LEVELS = [
  { label: "Beginner", value: "beginner" },
  { label: "Intermediate", value: "intermediate" },
  { label: "Advanced", value: "advanced" },
] as const;

export const PROJECT_STATUS = {
  pending: { label: "Pending", color: "yellow" },
  active: { label: "Active", color: "blue" },
  review: { label: "In Review", color: "purple" },
  revision: { label: "Revision", color: "orange" },
  completed: { label: "Completed", color: "green" },
  cancelled: { label: "Cancelled", color: "red" },
  disputed: { label: "Disputed", color: "red" },
} as const;
