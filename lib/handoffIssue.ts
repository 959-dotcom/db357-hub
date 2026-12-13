import "server-only";
import { couponDeskAction, readHandoffSecret as readCouponSecret, signCouponHandoff } from "@/lib/couponHandoff";
import { dmckDeskAction, readHandoffSecret as readDmckSecret, signDmckHandoff } from "@/lib/dmckHandoff";
import { landDeskAction, readHandoffSecret as readLandSecret, signLandHandoff } from "@/lib/landHandoff";
import { loanDeskAction, readHandoffSecret as readLoanSecret, signLoanHandoff } from "@/lib/loanHandoff";
import { getGate } from "@/lib/session";
import type { PublicUser } from "@/lib/types";

export const HANDOFF_APPS = ["land", "loan", "coupon", "dmck"] as const;
export type HandoffApp = (typeof HANDOFF_APPS)[number];

export function isHandoffApp(value: string): value is HandoffApp {
  return (HANDOFF_APPS as readonly string[]).includes(value);
}

export type HandoffIssue =
  | { ok: true; token: string; action: string; name: string }
  | { ok: false; kind: "login" | "mfa" | "forbidden" | "unconfigured" | "noemail"; message: string };

const DESKS = {
  land: {
    name: "Land Desk",
    denied: "Land Desk is not assigned to this account.",
    unconfigured: "Land Desk handoff is not configured. Set LAND_HANDOFF_SECRET on the hub and on Land.",
    noEmail: "This hub account has no email Land Desk can match.",
    permitted: (user: PublicUser) => user.permissions.can_access_land === true,
    secret: readLandSecret,
    sign: signLandHandoff,
    action: landDeskAction,
  },
  loan: {
    name: "Loan Book",
    denied: "Loan Book is not assigned to this account.",
    unconfigured: "Loan Book handoff is not configured. Set LOAN_HANDOFF_SECRET on the hub and on Loan.",
    noEmail: "This hub account has no email Loan Book can match.",
    permitted: (user: PublicUser) => user.role === "super_admin" || user.permissions.can_access_loan === true,
    secret: readLoanSecret,
    sign: signLoanHandoff,
    action: loanDeskAction,
  },
  coupon: {
    name: "Coupon Desk",
    denied: "Coupon Desk is not assigned to this account.",
    unconfigured: "Coupon Desk handoff is not configured. Set COUPON_HANDOFF_SECRET on the hub and on Coupon.",
    noEmail: "This hub account has no email Coupon Desk can match.",
    permitted: (user: PublicUser) => user.role === "super_admin" || user.permissions.can_access_coupon === true,
    secret: readCouponSecret,
    sign: signCouponHandoff,
    action: couponDeskAction,
  },
  dmck: {
    name: "DM-CK",
    denied: "DM-CK is not assigned to this account.",
    unconfigured: "DM-CK handoff is not configured. Set DMCK_HANDOFF_SECRET on the hub and on DM-CK.",
    noEmail: "This hub account has no email DM-CK can match.",
    permitted: (user: PublicUser) => user.permissions.can_access_dmck === true,
    secret: readDmckSecret,
    sign: signDmckHandoff,
    action: dmckDeskAction,
  },
} as const;

export async function issueHandoff(app: HandoffApp): Promise<HandoffIssue> {
  const gate = await getGate();
  if (gate.kind === "mfa") return { ok: false, kind: "mfa", message: "Authenticator required." };
  if (gate.kind !== "user") return { ok: false, kind: "login", message: "Sign in required." };

  const desk = DESKS[app];
  if (!desk.permitted(gate.user)) return { ok: false, kind: "forbidden", message: desk.denied };

  const secret = desk.secret();
  if (!secret) return { ok: false, kind: "unconfigured", message: desk.unconfigured };

  const token = desk.sign(gate.user.email, secret);
  if (!token) return { ok: false, kind: "noemail", message: desk.noEmail };

  return { ok: true, token, action: desk.action(), name: desk.name };
}
