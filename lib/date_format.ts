import { NEVER_EXPIRES_AT } from "@/constants/epoch_time";

export const formatEpochDate = (epochDate: number): string => {
  const formattedDate = new Date(epochDate * 1000).toLocaleDateString("en-US", {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
  return formattedDate;
};

export const formatExpiry = (expiresAt?: number): string =>
  !expiresAt || expiresAt >= NEVER_EXPIRES_AT
    ? "Never"
    : formatEpochDate(expiresAt);
