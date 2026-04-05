import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function safeDate(date: any): Date {
  if (!date) return new Date();
  if (date instanceof Date) return date;
  
  // Handle Firestore Timestamp
  if (typeof date.toDate === 'function') {
    return date.toDate();
  }
  
  // Handle plain object Timestamp (e.g. from JSON)
  if (date && typeof date.seconds === 'number') {
    return new Date(date.seconds * 1000);
  }

  const parsed = new Date(date);
  if (isNaN(parsed.getTime())) {
    return new Date();
  }
  
  return parsed;
}
