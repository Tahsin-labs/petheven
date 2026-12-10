'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { TableSkeleton } from '@/components/common/LoadingSkeleton';
import { PageHeader } from '@/components/common/PageHeader';
import { PaginationBar } from '@/components/common/PaginationBar';
import { PriceText } from '@/components/common/PriceText';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatDate } from '@/lib/format';
import { orderService } from '@/services/order.service';

export default function UserOrdersPage() {
  const [status, setStatus] = useState<string>('ALL');
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['my-orders', status, page],
    queryFn: () =>
      orderService.listMy({
        status: status === 'ALL' ? undefined : status,
        page,
        limit: 10,
      }),
  });

  const orders = data?.data || [];

  return (
    <div className="space-y-6">
      <PageHeader title="My Orders" description="Track and manage your orders." />

      <Tabs
        value={status}
        onValueChange={(v) => {
          setStatus(v);
          setPage(1);
        }}
      >
        <TabsList>
          <TabsTrigger value="ALL">All</TabsTrigger>
          <TabsTrigger value="CONFIRMED">Confirmed</TabsTrigger>
          <TabsTrigger value="ON_THE_WAY">On the Way</TabsTrigger>
          <TabsTrigger value="DELIVERED">Delivered</TabsTrigger>
          <TabsTrigger value="CANCELLED">Cancelled</TabsTrigger>
        </TabsList>
      </Tabs>

      {isLoading ? (
        <TableSkeleton rows={4} />
      ) : isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : orders.length === 0 ? (
        <EmptyState title="No orders found" />
      ) : (
        <div className="space-y-4">
          {orders.map((ord) => (
            <Link key={ord.id} href={`/dashboard/orders/${ord.id}`} className="block">
              <Card className="transition-shadow hover:shadow-md">
                <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold">{ord.orderNumber}</span>
                      <StatusBadge status={ord.status} />
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Seller: {ord.provider?.businessName || ord.provider?.name} ·{' '}
                      {formatDate(ord.createdAt)} · {ord.items.length} item(s)
                    </p>
                  </div>
                  <PriceText amount={ord.subtotal} className="text-lg font-bold" />
                </CardContent>
              </Card>
            </Link>
          ))}
          {data?.meta ? (
            <PaginationBar meta={data.meta} onPageChange={setPage} />
          ) : null}
        </div>
      )}
    </div>
  );
}
