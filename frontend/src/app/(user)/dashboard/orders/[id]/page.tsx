'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Star } from 'lucide-react';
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { formatDate } from '@/lib/format';
import { orderService } from '@/services/order.service';
import { reviewService } from '@/services/review.service';
import { ApiError } from '@/types';

export default function UserOrderDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [confirmAction, setConfirmAction] = useState<'receive' | 'cancel' | null>(
    null
  );
  const [reviewProductId, setReviewProductId] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const { data: order, isLoading, isError, refetch } = useQuery({
    queryKey: ['my-order', id],
    queryFn: () => orderService.getMyById(id),
  });

  const receiveMutation = useMutation({
    mutationFn: () => orderService.receiveMy(id),
    onSuccess: () => {
      toast.success('Order marked as delivered');
      setConfirmAction(null);
      void queryClient.invalidateQueries({ queryKey: ['my-order', id] });
      void queryClient.invalidateQueries({ queryKey: ['my-orders'] });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Action failed');
    },
  });

  const cancelMutation = useMutation({
    mutationFn: () => orderService.cancelMy(id),
    onSuccess: () => {
      toast.success('Order cancelled');
      setConfirmAction(null);
      void queryClient.invalidateQueries({ queryKey: ['my-order', id] });
      void queryClient.invalidateQueries({ queryKey: ['my-orders'] });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Cancel failed');
    },
  });

  const reviewMutation = useMutation({
    mutationFn: () =>
      reviewService.create(reviewProductId!, {
        rating,
        comment: comment.trim() || undefined,
      }),
    onSuccess: () => {
      toast.success('Review submitted!');
      setReviewProductId(null);
      setComment('');
      setRating(5);
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Review failed');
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

      {order.status === 'CANCELLED' ? (
        <Card className="border-destructive/40 bg-destructive/5">
          <CardContent className="p-4 text-sm text-destructive">
            This order was cancelled on {formatDate(order.cancelledAt)}.
          </CardContent>
        </Card>
      ) : order.progress ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Order Progress ({order.progress.percent}%)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mb-4 h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full bg-primary transition-all"
                style={{ width: `${order.progress.percent}%` }}
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              {order.progress.steps.map((step) => (
                <div key={step.key} className="flex flex-col items-center text-center">
                  <div
                    className={`mb-1 flex h-7 w-7 items-center justify-center rounded-full border ${
                      step.completed
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-muted-foreground/30 text-muted-foreground'
                    }`}
                  >
                    <Check className="h-4 w-4" />
                  </div>
                  <span className="text-xs font-medium">{step.label}</span>
                  <span className="text-[11px] text-muted-foreground">
                    {formatDate(step.at)}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : null}

      <div className="flex flex-wrap gap-3">
        {order.status === 'ON_THE_WAY' ? (
          <Button onClick={() => setConfirmAction('receive')}>
            Mark as Received
          </Button>
        ) : null}
        {order.status === 'CONFIRMED' ? (
          <Button
            variant="destructive"
            onClick={() => setConfirmAction('cancel')}
          >
            Cancel Order
          </Button>
        ) : null}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Items</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {order.items.map((item, idx) => (
            <div
              key={item.id || idx}
              className="flex items-center justify-between border-b pb-3 last:border-0 last:pb-0"
            >
              <div>
                <p className="font-medium">{item.title}</p>
                <p className="text-xs text-muted-foreground">
                  <PriceText amount={item.unitPrice} /> × {item.quantity}
                </p>
              </div>
              {order.status === 'DELIVERED' && item.productId ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setReviewProductId(item.productId!)}
                >
                  Write a Review
                </Button>
              ) : null}
            </div>
          ))}
          <div className="flex justify-between pt-2 font-bold">
            <span>Subtotal</span>
            <PriceText amount={order.subtotal} />
          </div>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={confirmAction !== null}
        onOpenChange={(o) => !o && setConfirmAction(null)}
        title={
          confirmAction === 'receive'
            ? 'Confirm delivery?'
            : 'Cancel this order?'
        }
        description={
          confirmAction === 'receive'
            ? 'This marks the order as DELIVERED.'
            : 'This will cancel the order and restore product stock.'
        }
        isLoading={receiveMutation.isPending || cancelMutation.isPending}
        onConfirm={() => {
          if (confirmAction === 'receive') receiveMutation.mutate();
          if (confirmAction === 'cancel') cancelMutation.mutate();
        }}
      />

      <Dialog
        open={Boolean(reviewProductId)}
        onOpenChange={(o) => !o && setReviewProductId(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Write a Review</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Rating</Label>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    className="p-1"
                  >
                    <Star
                      className={`h-6 w-6 ${
                        n <= rating
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-muted-foreground'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rev-comment">Comment (Optional)</Label>
              <Textarea
                id="rev-comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
            </div>
            <Button
              className="w-full"
              disabled={reviewMutation.isPending}
              onClick={() => reviewMutation.mutate()}
            >
              {reviewMutation.isPending ? 'Submitting...' : 'Submit Review'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
