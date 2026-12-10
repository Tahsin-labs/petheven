'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { ErrorState } from '@/components/common/ErrorState';
import { PageHeader } from '@/components/common/PageHeader';
import { PriceText } from '@/components/common/PriceText';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDate } from '@/lib/format';
import { orderService } from '@/services/order.service';
import { ApiError } from '@/types';

export default function ProviderOrderDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [confirmAction, setConfirmAction] = useState<'ship' | 'cancel' | null>(
    null
  );

  const { data: order, isLoading, isError, refetch } = useQuery({
    queryKey: ['provider-order', id],
    queryFn: () => orderService.getProviderById(id),
  });

  const shipMutation = useMutation({
    mutationFn: () => orderService.shipProvider(id),
    onSuccess: () => {
      toast.success('Order marked as On the Way');
      setConfirmAction(null);
      void queryClient.invalidateQueries({ queryKey: ['provider-order', id] });
      void queryClient.invalidateQueries({ queryKey: ['provider-orders'] });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Update failed');
    },
  });

  const cancelMutation = useMutation({
    mutationFn: () => orderService.cancelProvider(id),
    onSuccess: () => {
      toast.success('Order cancelled');
      setConfirmAction(null);
      void queryClient.invalidateQueries({ queryKey: ['provider-order', id] });
      void queryClient.invalidateQueries({ queryKey: ['provider-orders'] });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Cancel failed');
    },
  });

  if (isLoading) return <Skeleton className="h-64 w-full" />;
  if (isError || !order) return <ErrorState onRetry={() => void refetch()} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Order ${order.orderNumber}`}
        description={`Placed on ${formatDate(order.createdAt)}`}
        action={<StatusBadge status={order.status} />}
      />

      {order.status === 'CONFIRMED' ? (
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => setConfirmAction('ship')}>
            Mark as On the Way
          </Button>
          <Button
            variant="destructive"
            onClick={() => setConfirmAction('cancel')}
          >
            Cancel Order
          </Button>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Shipping Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            <p className="font-medium">{order.shippingName}</p>
            <p className="text-muted-foreground">{order.shippingPhone}</p>
            <p className="text-muted-foreground">
              {order.shippingAddress}, {order.shippingCity}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Items</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {order.items.map((item, idx) => (
              <div key={item.id || idx} className="flex justify-between">
                <span>
                  {item.title} × {item.quantity}
                </span>
                <PriceText amount={item.unitPrice} />
              </div>
            ))}
            <div className="flex justify-between border-t pt-2 font-bold">
              <span>Subtotal</span>
              <PriceText amount={order.subtotal} />
            </div>
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={confirmAction !== null}
        onOpenChange={(o) => !o && setConfirmAction(null)}
        title={
          confirmAction === 'ship'
            ? 'Mark order as On the Way?'
            : 'Cancel this order?'
        }
        description={
          confirmAction === 'ship'
            ? 'The customer will see the order is on the way.'
            : 'This will cancel the order and restore product stock.'
        }
        isLoading={shipMutation.isPending || cancelMutation.isPending}
        onConfirm={() => {
          if (confirmAction === 'ship') shipMutation.mutate();
          if (confirmAction === 'cancel') cancelMutation.mutate();
        }}
      />
    </div>
  );
}
