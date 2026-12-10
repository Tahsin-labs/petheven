import { Badge } from '@/components/ui/badge';
import { OrderStatus } from '@/types';

const STATUS_STYLE: Record<OrderStatus, { label: string; className: string }> = {
  PENDING_PAYMENT: {
    label: 'Pending Payment',
    className: 'bg-amber-500/15 text-amber-700 dark:text-amber-400',
  },
  CONFIRMED: {
    label: 'Confirmed',
    className: 'bg-blue-500/15 text-blue-700 dark:text-blue-400',
  },
  ON_THE_WAY: {
    label: 'On the Way',
    className: 'bg-purple-500/15 text-purple-700 dark:text-purple-400',
  },
  DELIVERED: {
    label: 'Delivered',
    className: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
  },
  CANCELLED: {
    label: 'Cancelled',
    className: 'bg-red-500/15 text-red-700 dark:text-red-400',
  },
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  const cfg = STATUS_STYLE[status] || STATUS_STYLE.PENDING_PAYMENT;
  return (
    <Badge variant="secondary" className={cfg.className}>
      {cfg.label}
    </Badge>
  );
}
