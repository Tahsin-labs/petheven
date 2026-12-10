'use client';

import { AlertTriangle } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

function CancelContent() {
  const tranId = useSearchParams().get('tranId');
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Card className="text-center">
        <CardHeader>
          <AlertTriangle className="mx-auto mb-2 h-12 w-12 text-amber-500" />
          <CardTitle>Payment Cancelled</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            You cancelled the payment{tranId ? ` (${tranId})` : ''}. Your cart
            items are still saved.
          </p>
          <Link href="/cart">
            <Button>Back to Cart</Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}

export default function PaymentCancelPage() {
  return (
    <Suspense>
      <CancelContent />
    </Suspense>
  );
}
