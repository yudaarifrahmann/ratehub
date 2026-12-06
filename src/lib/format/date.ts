const JAKARTA_TIMEZONE = "Asia/Jakarta";
const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Mengembalikan string tanggal YYYY-MM-DD sesuai zona waktu Asia/Jakarta.
 */
export function getJakartaDateKey(date: Date | string): string {
  const parsed = typeof date === "string" ? new Date(date) : date;

  return new Intl.DateTimeFormat("en-CA", {
    timeZone: JAKARTA_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(parsed);
}

/**
 * Validasi format YYYY-MM-DD sebelum dipakai pada query rentang tanggal.
 */
export function isValidDateKey(value: string | undefined): value is string {
  if (!value || !DATE_KEY_PATTERN.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);
  const utcCheck = new Date(Date.UTC(year, month - 1, day));

  return (
    utcCheck.getUTCFullYear() === year &&
    utcCheck.getUTCMonth() === month - 1 &&
    utcCheck.getUTCDate() === day
  );
}

/**
 * Mengubah tanggal kalender YYYY-MM-DD (WIB) menjadi timestamp ISO awal hari (00:00:00.000+07:00).
 */
export function getJakartaDayStartIso(dateKey: string): string {
  return new Date(`${dateKey}T00:00:00.000+07:00`).toISOString();
}

/**
 * Mengubah tanggal kalender YYYY-MM-DD (WIB) menjadi timestamp ISO akhir hari (23:59:59.999+07:00).
 */
export function getJakartaDayEndIso(dateKey: string): string {
  return new Date(`${dateKey}T23:59:59.999+07:00`).toISOString();
}

/**
 * Mengembalikan daftar N hari terakhir (urutan kronologis) dalam format YYYY-MM-DD Asia/Jakarta.
 */
export function getLastNDaysJakartaKeys(days: number): string[] {
  const todayKey = getJakartaDateKey(new Date());
  const todayNoonUtc = new Date(`${todayKey}T12:00:00.000Z`);
  const keys: string[] = [];

  for (let offset = days - 1; offset >= 0; offset--) {
    const target = new Date(todayNoonUtc.getTime() - offset * 86_400_000);
    keys.push(target.toISOString().slice(0, 10));
  }

  return keys;
}

/**
 * Memformat timestamp ISO ke tanggal & jam lokal Asia/Jakarta (WIB).
 */
export function formatJakartaDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  const formatted = new Intl.DateTimeFormat("id-ID", {
    timeZone: JAKARTA_TIMEZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);

  return `${formatted} WIB`;
}

/**
 * Memformat tanggal YYYY-MM-DD (WIB) menjadi label singkat grafik, mis. "06 Des".
 */
export function formatJakartaShortDate(dateKey: string): string {
  const date = new Date(`${dateKey}T12:00:00.000+07:00`);
  if (Number.isNaN(date.getTime())) {
    return dateKey;
  }

  return new Intl.DateTimeFormat("id-ID", {
    timeZone: JAKARTA_TIMEZONE,
    day: "2-digit",
    month: "short",
  }).format(date);
}

/**
 * Memformat tanggal YYYY-MM-DD (WIB) secara lengkap untuk tooltip, mis. "06 Desember 2026".
 */
export function formatJakartaFullDate(dateKey: string): string {
  const date = new Date(`${dateKey}T12:00:00.000+07:00`);
  if (Number.isNaN(date.getTime())) {
    return dateKey;
  }

  return new Intl.DateTimeFormat("id-ID", {
    timeZone: JAKARTA_TIMEZONE,
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
}

/**
 * Memformat nilai rating numerik agar tampil rapi tanpa desimal berlebih.
 */
export function formatRatingScore(value: number): string {
  if (!Number.isFinite(value)) {
    return "0";
  }

  return Number.isInteger(value)
    ? String(value)
    : Number(value.toFixed(2)).toString();
}
