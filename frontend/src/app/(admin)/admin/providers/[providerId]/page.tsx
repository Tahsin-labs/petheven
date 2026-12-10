'use client';

import { useQuery } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { PageHeader } from '@/components/common/PageHeader';
import { PaginationBar } from '@/components/common/PaginationBar';
import { PriceText } from '@/components/common/PriceText';
import { Rating } from '@/components/common/Rating';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { adminService } from '@/services/admin.service';

interface ProviderDetail {
  id: string;
  name: string;
  email: string;
  businessName?: string | null;
  productCount: number;
  totalOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  revenue: string;
  avgRating: number;
  ratingCount: number;
}

export default function AdminProviderDetailsPage() {
  const { providerId } = useParams<{ providerId: string }>();
  const [prodPage, setProdPage] = useState(1);
  const [ordPage, setOrdPage] = useState(1);

  const { data: provider, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-provider', providerId],
    queryFn: () =>
      adminService.getProviderById(providerId) as Promise<ProviderDetail>,
  });

  const { data: productsData } = useQuery({
    queryKey: ['admin-provider-products', providerId, prodPage],
    queryFn: () =>
      adminService.getProviderProducts(providerId, { page: prodPage, limit: 10 }),
  });

  const { data: ordersData } = useQuery({
    queryKey: ['admin-provider-orders', providerId, ordPage],
    queryFn: () =>
      adminService.listOrders({ providerId, page: ordPage, limit: 10 }),
  });

  if (isLoading) return <Skeleton className="h-64 w-full" />;
  if (isError || !provider) return <ErrorState onRetry={() => void refetch()} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title={provider.businessName || provider.name}
        description={provider.email}
      />

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground">
              Products
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xl font-bold">
            {provider.productCount}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground">
              Completed / Cancelled
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xl font-bold">
            {provider.completedOrders} / {provider.cancelledOrders}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground">
              Revenue
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xl font-bold text-primary">
            <PriceText amount={provider.revenue} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground">Rating</CardTitle>
          </CardHeader>
          <CardContent>
            <Rating value={provider.avgRating} count={provider.ratingCount} />
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="products">
        <TabsList>
          <TabsTrigger value="products">Products (incl. inactive)</TabsTrigger>
          <TabsTrigger value="orders">Orders</TabsTrigger>
        </TabsList>
        <TabsContent value="products" className="mt-4 space-y-3">
          {productsData?.data.length === 0 ? (
            <EmptyState title="No products" />
          ) : (
            productsData?.data.map((p) => (
              <Card key={p.id}>
                <CardContent className="flex items-center justify-between p-4">
                  <div>
                    <p className="font-medium">{p.title}</p>
                    <p className="text-xs text-muted-foreground">
                      Stock: {p.stock} · <PriceText amount={p.price} />
                    </p>
                  </div>
                  <Badge variant={p.isActive ? 'secondary' : 'destructive'}>
                    {p.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </CardContent>
              </Card>
            ))
          )}
          {productsData?.meta ? (
            <PaginationBar meta={productsData.meta} onPageChange={setProdPage} />
          ) : null}
        </TabsContent>
        <TabsContent value="orders" className="mt-4 space-y-3">
          {ordersData?.data.length === 0 ? (
            <EmptyState title="No orders" />
          ) : (
            ordersData?.data.map((o) => (
              <Card key={o.id}>
                <CardContent className="flex items-center justify-between p-4">
                  <div>
                    <p className="font-medium">{o.orderNumber}</p>
                    <p className="text-xs text-muted-foreground">
                      Customer: {o.user?.name}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <PriceText amount={o.subtotal} />
                    <StatusBadge status={o.status} />
                  </div>
                </CardContent>
              </Card>
            ))
          )}
          {ordersData?.meta ? (
            <PaginationBar meta={ordersData.meta} onPageChange={setOrdPage} />
          ) : null}
        </TabsContent>
      </Tabs>
    </div>
  );
}
