const StatTile = ({
  label,
  value,
  unit,
}: {
  label: string;
  value: string;
  unit?: string;
}) => (
  <div className="rounded-xl border bg-card p-4">
    <p className="text-sm font-mono text-muted-foreground">{label}</p>
    <p className="mt-1 text-2xl font-semibold">
      {value}
      {unit && (
        <span className="ml-1 text-sm font-normal text-muted-foreground">
          {unit}
        </span>
      )}
    </p>
  </div>
);

export default StatTile;
