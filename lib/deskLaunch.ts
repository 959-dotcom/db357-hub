import { COUPON_LAUNCH_PATH } from "@/lib/couponHandoff";
import { DMCK_LAUNCH_PATH } from "@/lib/dmckHandoff";
import { landLaunchHref } from "@/lib/landHandoff";
import { LOAN_LAUNCH_PATH } from "@/lib/loanHandoff";

/** Land, DM-CK, Coupon, and Loan each post a handoff token. Aircon stays a plain link. */
export function deskLaunchHref(key: string, href: string): string {
  if (key === "dmck") return DMCK_LAUNCH_PATH;
  if (key === "coupon") return COUPON_LAUNCH_PATH;
  if (key === "loan") return LOAN_LAUNCH_PATH;
  return landLaunchHref(key, href);
}
