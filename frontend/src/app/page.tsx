'use client';

import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Search, ShieldCheck, ShoppingBag, Truck } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { CardGridSkeleton } from '@/components/common/LoadingSkeleton';
import { ProductCard } from '@/components/product/ProductCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { categoryService } from '@/services/category.service';
import { productService } from '@/services/product.service';
import { Product } from '@/types';

export default function HomePage() {
  const router = useRouter();
  const [search, setSearch] = useState('');

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: categoryService.list,
  });

  const { data: latestData, isLoading: loadingLatest } = useQuery({
    queryKey: ['products', 'latest'],
    queryFn: () =>
      productService.listPublic({ sortBy: 'createdAt', order: 'desc', limit: 4 }),
  });

  const { data: topRatedData, isLoading: loadingTop } = useQuery({
    queryKey: ['products', 'top-rated'],
    queryFn: () =>
      productService.listPublic({ sortBy: 'avgRating', order: 'desc', limit: 4 }),
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = search.trim();
    router.push(q ? `/products?search=${encodeURIComponent(q)}` : '/products');
  };

  const latestProducts = (latestData?.data as Product[]) || [];
  const topRatedProducts = (topRatedData?.data as Product[]) || [];

  return (
    <div className="space-y-16 pb-16">
      <section className="border-b bg-muted/30 py-16 sm:py-24">
        <div className="mx-auto max-w-4xl px-4 text-center">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            Everything Your Pets Need, Delivered
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-muted-foreground">
            Shop food, toys, grooming, and wellness essentials from verified
            providers across Bangladesh.
          </p>
          <form
            onSubmit={handleSearch}
            className="mx-auto mt-8 flex max-w-lg gap-2"
          >
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search pet food, toys, beds..."
                className="pl-9"
              />
            </div>
            <Button type="submit">Search</Button>
          </form>

          {categories && categories.length > 0 ? (
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {categories.map((cat) => (
                <Link key={cat.id} href={`/products?categoryId=${cat.id}`}>
                  <Badge
                    variant="secondary"
                    className="cursor-pointer px-3 py-1 text-xs hover:bg-primary hover:text-primary-foreground"
                  >
                    {cat.name}
                  </Badge>
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl font-bold">Latest Products</h2>
          <Link
            href="/products?sortBy=createdAt&order=desc"
            className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {loadingLatest ? (
          <CardGridSkeleton count={4} />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {latestProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl font-bold">Top Rated</h2>
          <Link
            href="/products?sortBy=avgRating&order=desc"
            className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {loadingTop ? (
          <CardGridSkeleton count={4} />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {topRatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <h2 className="mb-6 text-center text-2xl font-bold">How It Works</h2>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="rounded-lg border p-6 text-center">
            <ShoppingBag className="mx-auto mb-3 h-8 w-8 text-primary" />
            <h3 className="font-semibold">1. Browse & Add to Cart</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Explore products from multiple pet-supply providers in one cart.
            </p>
          </div>
          <div className="rounded-lg border p-6 text-center">
            <ShieldCheck className="mx-auto mb-3 h-8 w-8 text-primary" />
            <h3 className="font-semibold">2. Pay Securely</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Checkout safely with SSLCommerz in BDT.
            </p>
          </div>
          <div className="rounded-lg border p-6 text-center">
            <Truck className="mx-auto mb-3 h-8 w-8 text-primary" />
            <h3 className="font-semibold">3. Track & Receive</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Follow your order progress bar from confirmation to delivery.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
