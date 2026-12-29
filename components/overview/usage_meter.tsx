import { CircleAlert, CircleCheck, TriangleAlert } from "lucide-react";

const LEVELS = {
  good: { label: "Healthy", color: "#0aac23", Icon: CircleCheck },
  warning: { label: "High", color: "#fbb315", Icon: TriangleAlert },
  critical: { label: "Critical", color: "#dc3c3d", Icon: CircleAlert },
};

const levelOf = (percentage: number) => {
  if (percentage >= 90) return LEVELS.critical;
  if (percentage >= 75) return LEVELS.warning;
  return LEVELS.good;
};

const UsageMeter = ({
  label,
  percentage,
  detail,
}: {
  label: string;
  percentage: number;
  detail?: string;
}) => {
  const value = Math.min(100, Math.max(0, percentage));
  const level = levelOf(value);

  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="flex items-center justify-between text-sm">
        <span className="font-mono text-muted-foreground">{label}</span>
        <span className="flex items-center gap-1 font-mono">
          <level.Icon className="h-4 w-4" style={{ color: level.color }} />
          {level.label}
        </span>
      </div>
      <p className="my-2 text-3xl font-semibold">{value.toFixed(1)}%</p>
      <div
        role="meter"
        aria-label={label}
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-2 overflow-hidden rounded-full"
        // The track is a faint step of the same color as the fill.
        style={{
          backgroundColor: `color-mix(in oklab, ${level.color} 20%, transparent)`,
        }}
      >
        <div
          className="h-full rounded-full"
          style={{ width: `${value}%`, backgroundColor: level.color }}
        />
      </div>
      <p className="mt-2 min-h-5 text-sm text-muted-foreground font-mono">
        {detail}
      </p>
    </div>
  );
};

export default UsageMeter;
