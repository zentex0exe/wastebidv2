import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

/**
 * A utility function to seamlessly merge Tailwind CSS classes using clsx and tailwind-merge.
 * This handles conditional classes and prevents class conflicts.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
