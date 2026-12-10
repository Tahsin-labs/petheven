'use client';

import { useQuery } from '@tanstack/react-query';
import { ErrorState } from '@/components/common/ErrorState';
import { CardGridSkeleton } from '@/components/common/LoadingSkeleton';
import { PageHeader } from '@/components/common/PageHeader';
import { PriceText } from '@/components/common/PriceText';
import { Rating } from '@/components/common/Rating';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { providerService } from '@/services/provider.service';

export default function ProviderDashboardPage() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['provider-dashboard'],
    queryFn: providerService.getDashboard,
  });

  if (isLoading) return <CardGridSkeleton count={6} />;
  if (isError || !data) return <ErrorState onRetry={() => void refetch()} />;

  const totalForBars = Math.max(data.totalOrders, 1);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Provider Dashboard"
        description="Overview of your products, orders, and revenue."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">
              Total Products
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold">
            {data.totalProducts}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">
              Total Orders
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold">
            {data.totalOrders}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">
              Revenue (Delivered)
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold text-primary">
            <PriceText amount={data.revenue} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">
              Completed Orders
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold">
            {data.completedOrders}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">
              Cancelled Orders
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold">
            {data.cancelledOrders}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">
              Average Rating
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Rating value={data.avgRating} count={data.ratingCount} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Orders by Status</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {Object.entries(data.ordersByStatus).map(([status, count]) => (
            <div key={status} className="space-y-1">
              <div className="flex justify-between text-xs font-medium">
                <span>{status}</span>
                <span>{count}</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full bg-primary"
                  style={{ width: `${Math.round((count / totalForBars) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
