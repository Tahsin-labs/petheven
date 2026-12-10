'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { TableSkeleton } from '@/components/common/LoadingSkeleton';
import { PageHeader } from '@/components/common/PageHeader';
import { PaginationBar } from '@/components/common/PaginationBar';
import { Rating } from '@/components/common/Rating';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { adminService } from '@/services/admin.service';

interface ProviderRow {
  id: string;
  name: string;
  email: string;
  businessName?: string | null;
  productCount: number;
  completedOrders: number;
  cancelledOrders: number;
  avgRating: number;
  ratingCount: number;
}

export default function AdminProvidersPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-providers', search, page],
    queryFn: () =>
      adminService.listProviders({
        search: search || undefined,
        page,
        limit: 10,
      }),
  });

  const providers = (data?.data as ProviderRow[]) || [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Providers"
        description="Seller performance, completed/cancelled orders, and ratings."
      />

      <Input
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setPage(1);
        }}
        placeholder="Search providers..."
        className="max-w-xs"
      />

      {isLoading ? (
        <TableSkeleton rows={5} />
      ) : isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : providers.length === 0 ? (
        <EmptyState title="No providers found" />
      ) : (
        <>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Provider</TableHead>
                  <TableHead>Products</TableHead>
                  <TableHead>Completed</TableHead>
                  <TableHead>Cancelled</TableHead>
                  <TableHead>Rating</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {providers.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <Link
                        href={`/admin/providers/${p.id}`}
                        className="font-medium hover:text-primary hover:underline"
                      >
                        {p.businessName || p.name}
                      </Link>
                      <p className="text-xs text-muted-foreground">{p.email}</p>
                    </TableCell>
                    <TableCell>{p.productCount}</TableCell>
                    <TableCell>{p.completedOrders}</TableCell>
                    <TableCell>{p.cancelledOrders}</TableCell>
                    <TableCell>
                      <Rating value={p.avgRating} count={p.ratingCount} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          {data?.meta ? (
            <PaginationBar meta={data.meta} onPageChange={setPage} />
          ) : null}
        </>
      )}
    </div>
  );
}
