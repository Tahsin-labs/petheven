'use client';

import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Clock } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { ErrorState } from '@/components/common/ErrorState';
import { PriceText } from '@/components/common/PriceText';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { checkoutService } from '@/services/checkout.service';

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const tranId = searchParams.get('tranId') || '';

  const { data: payment, isLoading, isError, refetch } = useQuery({
    queryKey: ['payment', tranId],
    queryFn: () => checkoutService.getPaymentStatus(tranId),
    enabled: Boolean(tranId),
    refetchInterval: (query) =>
      query.state.data?.status === 'PENDING' ? 3000 : false,
  });

  if (!tranId) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <ErrorState message="Missing transaction ID." />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : isError || !payment ? (
        <ErrorState
          message="Could not load payment status."
          onRetry={() => void refetch()}
        />
      ) : (
        <Card>
          <CardHeader className="text-center">
            {payment.status === 'PAID' ? (
              <CheckCircle2 className="mx-auto mb-2 h-12 w-12 text-emerald-500" />
            ) : (
              <Clock className="mx-auto mb-2 h-12 w-12 text-amber-500" />
            )}
            <CardTitle className="text-2xl">
              {payment.status === 'PAID'
                ? 'Payment Successful!'
                : 'Confirming Your Payment...'}
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Transaction ID: {payment.tranId}
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between text-sm">
              <span>Total Paid</span>
              <PriceText amount={payment.totalAmount} className="font-bold" />
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">Orders Created:</p>
              {payment.orders.map((ord) => (
                <Link
                  key={ord.id}
                  href={`/dashboard/orders/${ord.id}`}
                  className="flex items-center justify-between rounded-md border p-3 hover:bg-muted/50"
                >
                  <span className="font-medium">{ord.orderNumber}</span>
                  <div className="flex items-center gap-3">
                    <PriceText amount={ord.subtotal} className="text-sm" />
                    <StatusBadge status={ord.status} />
                  </div>
                </Link>
              ))}
            </div>
            <div className="pt-2 text-center">
              <Link href="/dashboard/orders">
                <Button>View My Orders</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense>
      <PaymentSuccessContent />
    </Suspense>
  );
}
