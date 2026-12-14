import type { AuditAction, Role, Status } from "@/lib/types";

export const ROLE_LABEL: Record<Role, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
  staff: "Staff",
  agent: "Agent",
};

export const STATUS_LABEL: Record<Status, string> = {
  pending: "Pending",
  active: "Active",
  suspended: "Suspended",
};

export const ACTION_LABEL: Record<AuditAction, string> = {
  login_success: "Signed in",
  login_failed: "Sign-in failed",
  password_changed: "Password changed",
  password_reset_requested: "Reset requested",
  mfa_enabled: "Authenticator enabled",
  unauthorized_app_attempt: "Unauthorized desk",
  permission_changed: "Permission changed",
  account_locked: "Account locked",
  user_created: "Account created",
};

const HUB_TIME_ZONE = "Asia/Bangkok";
const HUB_LOCALE = "en-GB";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

const BANGKOK_PARTS = new Intl.DateTimeFormat(HUB_LOCALE, {
  timeZone: HUB_TIME_ZONE,
  numberingSystem: "latn",
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function bangkokClock(date: Date) {
  const parts = BANGKOK_PARTS.formatToParts(date);
  const read = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value);
  let hour = read("hour");
  if (hour === 24) hour = 0;
  const minute = read("minute");
  const day = read("day");
  const month = read("month");
  if (![hour, minute, day, month].every((value) => Number.isInteger(value))) return null;
  if (month < 1 || month > 12 || hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
  return { hour, minute, day, month };
}

export function greeting(fullName: string, now = new Date()) {
  const hour = bangkokClock(now)?.hour ?? 0;
  const part = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const first = fullName.trim().split(/\s+/)[0] || fullName;
  return `${part}, ${first}`;
}

export function initials(fullName: string) {
  const parts = fullName.trim().split(/\s+/).slice(0, 2);
  const letters = parts.map((part) => part[0]?.toUpperCase() ?? "").join("");
  return letters || "DB";
}

export function formatWhen(iso: string | null | undefined) {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  const clock = bangkokClock(date);
  if (!clock) return "—";
  return `${pad(clock.day)} ${MONTHS[clock.month - 1]}, ${pad(clock.hour)}:${pad(clock.minute)}`;
}

export function formatClock(now = new Date()) {
  const clock = bangkokClock(now);
  if (!clock) return "";
  return `${pad(clock.hour)}:${pad(clock.minute)}`;
}

export function remainingLabel(until: string, now = Date.now()) {
  const ms = Math.max(0, new Date(until).getTime() - now);
  const total = Math.ceil(ms / 1000);
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
