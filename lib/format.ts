import { format, formatDistanceToNowStrict, differenceInCalendarDays } from "date-fns";
import { es } from "date-fns/locale";

export function formatMXN(amount: number): string {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateMx(date: Date): string {
  return format(date, "d MMM yyyy", { locale: es });
}

export function formatKickoff(date: Date): string {
  return format(date, "EEE d MMM, HH:mm", { locale: es });
}

export function daysUntil(date: Date): number {
  return differenceInCalendarDays(date, new Date());
}

export function minutesUntil(date: Date): number {
  return Math.floor((date.getTime() - Date.now()) / 60_000);
}

export function timeFromNow(date: Date): string {
  return formatDistanceToNowStrict(date, { locale: es, addSuffix: true });
}
