export const formatNumber = (value: number | undefined): string =>
  value === undefined || Number.isNaN(value)
    ? "N/A"
    : value.toLocaleString("en-US", { maximumFractionDigits: 2 });

const UNITS = ["B", "KB", "MB", "GB", "TB", "PB"];

export const formatBytes = (bytes: number): string => {
  if (!Number.isFinite(bytes)) return "N/A";
  if (bytes < 1) return "0 B";
  const exponent = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    UNITS.length - 1,
  );
  return `${(bytes / 1024 ** exponent).toFixed(exponent ? 1 : 0)} ${UNITS[exponent]}`;
};
