import { formatBDT } from '@/lib/format';

export function PriceText({
  amount,
  className,
}: {
  amount: string | number;
  className?: string;
}) {
  return <span className={className}>{formatBDT(amount)}</span>;
}
