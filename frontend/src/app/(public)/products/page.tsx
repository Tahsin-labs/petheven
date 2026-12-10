'use client';

import { useQuery } from '@tanstack/react-query';
import { SlidersHorizontal } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { CardGridSkeleton } from '@/components/common/LoadingSkeleton';
import { PageHeader } from '@/components/common/PageHeader';
import { PaginationBar } from '@/components/common/PaginationBar';
import { ProductCard } from '@/components/product/ProductCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { categoryService } from '@/services/category.service';
import { productService } from '@/services/product.service';
import { Product } from '@/types';

function ProductsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const search = searchParams.get('search') || '';
  const categoryId = searchParams.get('categoryId') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const sortBy = searchParams.get('sortBy') || 'createdAt';
  const order = searchParams.get('order') || 'desc';
  const page = Number(searchParams.get('page') || '1');

  const [searchInput, setSearchInput] = useState(search);

  const updateParam = (updates: Record<string, string | undefined>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([k, v]) => {
      if (v) params.set(k, v);
      else params.delete(k);
    });
    router.push(`/products?${params.toString()}`);
  };

  useEffect(() => {
    const t = setTimeout(() => {
      if (searchInput !== search) {
        updateParam({ search: searchInput || undefined, page: '1' });
      }
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: categoryService.list,
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: [
      'products',
      { search, categoryId, minPrice, maxPrice, sortBy, order, page },
    ],
    queryFn: () =>
      productService.listPublic({
        search: search || undefined,
        categoryId: categoryId || undefined,
        minPrice: minPrice || undefined,
        maxPrice: maxPrice || undefined,
        sortBy,
        order,
        page,
        limit: 12,
      }),
  });

  const products = (data?.data as Product[]) || [];

  const filterControls = (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="cat-filter">Category</Label>
        <select
          id="cat-filter"
          value={categoryId}
          onChange={(e) =>
            updateParam({ categoryId: e.target.value || undefined, page: '1' })
          }
          className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm"
        >
          <option value="">All Categories</option>
          {categories?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1.5">
          <Label htmlFor="min-price">Min Price</Label>
          <Input
            id="min-price"
            type="number"
            value={minPrice}
            onChange={(e) =>
              updateParam({ minPrice: e.target.value || undefined, page: '1' })
            }
            placeholder="0"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="max-price">Max Price</Label>
          <Input
            id="max-price"
            type="number"
            value={maxPrice}
            onChange={(e) =>
              updateParam({ maxPrice: e.target.value || undefined, page: '1' })
            }
            placeholder="5000"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="sort-by">Sort By</Label>
        <select
          id="sort-by"
          value={`${sortBy}:${order}`}
          onChange={(e) => {
            const [sb, ord] = e.target.value.split(':');
            updateParam({ sortBy: sb, order: ord, page: '1' });
          }}
          className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm"
        >
          <option value="createdAt:desc">Newest</option>
          <option value="price:asc">Price: Low to High</option>
          <option value="price:desc">Price: High to Low</option>
          <option value="avgRating:desc">Top Rated</option>
        </select>
      </div>

      <Button
        variant="outline"
        className="w-full"
        onClick={() => {
          setSearchInput('');
          router.push('/products');
        }}
      >
        Reset Filters
      </Button>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <PageHeader
        title="Products"
        description="Browse all available pet supplies."
        action={
          <div className="flex items-center gap-2">
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search products..."
              className="w-48 sm:w-64"
            />
            <Sheet>
              <SheetTrigger className="inline-flex h-9 items-center gap-2 rounded-md border px-3 text-sm font-medium md:hidden">
                <SlidersHorizontal className="h-4 w-4" />
                Filters
              </SheetTrigger>
              <SheetContent side="left">
                <SheetHeader>
                  <SheetTitle>Filters</SheetTitle>
                </SheetHeader>
                <div className="mt-6">{filterControls}</div>
              </SheetContent>
            </Sheet>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
        <aside className="hidden md:block">{filterControls}</aside>
        <div className="md:col-span-3">
          {isLoading ? (
            <CardGridSkeleton count={6} />
          ) : isError ? (
            <ErrorState onRetry={() => void refetch()} />
          ) : products.length === 0 ? (
            <EmptyState
              title="No products found"
              description="Try adjusting your search or filter criteria."
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {products.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
              {data?.meta ? (
                <PaginationBar
                  meta={data.meta}
                  onPageChange={(p) => updateParam({ page: String(p) })}
                />
              ) : null}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense>
      <ProductsContent />
    </Suspense>
  );
}
