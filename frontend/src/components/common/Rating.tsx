import { Star } from 'lucide-react';

export function Rating({
  value,
  count,
}: {
  value: number | string;
  count?: number;
}) {
  const num = Number(value) || 0;
  return (
    <div className="inline-flex items-center gap-1 text-sm">
      <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
      <span className="font-medium">{num.toFixed(1)}</span>
      {count !== undefined ? (
        <span className="text-muted-foreground">({count})</span>
      ) : null}
    </div>
  );
}
