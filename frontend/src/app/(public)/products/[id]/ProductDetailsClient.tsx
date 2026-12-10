'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Minus, Plus, ShoppingCart, Store } from 'lucide-react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { PaginationBar } from '@/components/common/PaginationBar';
import { PriceText } from '@/components/common/PriceText';
import { Rating } from '@/components/common/Rating';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { formatDate } from '@/lib/format';
import { cartService } from '@/services/cart.service';
import { productService } from '@/services/product.service';
import { reviewService } from '@/services/review.service';
import { ApiError } from '@/types';

export function ProductDetailsClient({ id }: { id: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, isAuthenticated } = useAuth();
  const [selectedImg, setSelectedImg] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [reviewPage, setReviewPage] = useState(1);

  const {
    data: product,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['product', id],
    queryFn: () => productService.getPublicById(id),
  });

  const { data: reviewsData, isLoading: loadingReviews } = useQuery({
    queryKey: ['product-reviews', id, reviewPage],
    queryFn: () => reviewService.listByProduct(id, { page: reviewPage, limit: 5 }),
  });

  const addToCartMutation = useMutation({
    mutationFn: () => cartService.addItem(id, quantity),
    onSuccess: () => {
      toast.success('Added to cart');
      void queryClient.invalidateQueries({ queryKey: ['cart'] });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Failed to add to cart');
    },
  });

  if (isLoading) {
    return (
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-8 md:grid-cols-2">
        <Skeleton className="aspect-square w-full rounded-lg" />
        <div className="space-y-4">
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <ErrorState
          message="Product not found or failed to load."
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  const images = product.images || [];
  const activeUrl = images[selectedImg]?.url;
  const reviews = reviewsData?.data || [];

  const handleAddClick = () => {
    if (!isAuthenticated) {
      router.push(`/login?next=${encodeURIComponent(`/products/${id}`)}`);
      return;
    }
    addToCartMutation.mutate();
  };

  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-8 sm:px-6">
      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <div className="space-y-3">
          <div className="relative aspect-square w-full overflow-hidden rounded-lg border bg-muted">
            {activeUrl ? (
              <Image
                src={activeUrl}
                alt={product.title}
                fill
                className="object-cover"
                sizes="(max-width: 768px) 100vw, 50vw"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-muted-foreground">
                No image
              </div>
            )}
          </div>
          {images.length > 1 ? (
            <div className="flex gap-2 overflow-x-auto">
              {images.map((img, idx) => (
                <button
                  key={img.publicId || idx}
                  type="button"
                  onClick={() => setSelectedImg(idx)}
                  className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-md border-2 ${
                    selectedImg === idx ? 'border-primary' : 'border-transparent'
                  }`}
                >
                  <Image
                    src={img.url}
                    alt={`${product.title} ${idx + 1}`}
                    fill
                    className="object-cover"
                    sizes="64px"
                  />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className="space-y-5">
          <div>
            {product.category ? (
              <Badge variant="secondary" className="mb-2">
                {product.category.name}
              </Badge>
            ) : null}
            <h1 className="text-3xl font-bold">{product.title}</h1>
            <div className="mt-2 flex items-center gap-4">
              <PriceText
                amount={product.price}
                className="text-2xl font-bold text-primary"
              />
              <Rating value={product.avgRating} count={product.ratingCount} />
            </div>
          </div>

          <Badge variant={product.stock > 0 ? 'outline' : 'destructive'}>
            {product.stock > 0
              ? `${product.stock} available in stock`
              : 'Out of stock'}
          </Badge>

          <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
            {product.description}
          </p>

          {product.provider ? (
            <Card>
              <CardContent className="flex items-center justify-between p-4">
                <div className="flex items-center gap-3">
                  <Store className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-semibold">
                      {product.provider.businessName || product.provider.name}
                    </p>
                    <p className="text-xs text-muted-foreground">Verified Seller</p>
                  </div>
                </div>
                {product.provider.avgRating !== undefined ? (
                  <Rating
                    value={product.provider.avgRating}
                    count={product.provider.ratingCount}
                  />
                ) : null}
              </CardContent>
            </Card>
          ) : null}

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <div className="flex items-center rounded-md border">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1 || product.stock === 0}
              >
                <Minus className="h-4 w-4" />
              </Button>
              <span className="w-10 text-center text-sm font-medium">
                {quantity}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() =>
                  setQuantity((q) => Math.min(product.stock, q + 1))
                }
                disabled={quantity >= product.stock || product.stock === 0}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>

            {!isAuthenticated || user?.role === 'USER' ? (
              <Button
                size="lg"
                disabled={product.stock === 0 || addToCartMutation.isPending}
                onClick={handleAddClick}
                className="flex-1 sm:flex-initial"
              >
                <ShoppingCart className="mr-2 h-4 w-4" />
                {addToCartMutation.isPending ? 'Adding...' : 'Add to Cart'}
              </Button>
            ) : (
              <p className="text-xs text-muted-foreground">
                Only customer (USER) accounts can add items to cart.
              </p>
            )}
          </div>
        </div>
      </div>

      <Separator />

      <section className="space-y-4">
        <h2 className="text-xl font-bold">
          Customer Reviews ({product.ratingCount})
        </h2>
        {loadingReviews ? (
          <Skeleton className="h-24 w-full" />
        ) : reviews.length === 0 ? (
          <EmptyState
            title="No reviews yet"
            description="Customers who receive this product can leave a review."
          />
        ) : (
          <div className="space-y-4">
            {reviews.map((rev) => (
              <Card key={rev.id}>
                <CardContent className="space-y-2 p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Avatar className="h-7 w-7">
                        <AvatarImage src={rev.user.avatarUrl || undefined} />
                        <AvatarFallback>
                          {rev.user.name.slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-sm font-medium">{rev.user.name}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Rating value={rev.rating} />
                      <span className="text-xs text-muted-foreground">
                        {formatDate(rev.createdAt)}
                      </span>
                    </div>
                  </div>
                  {rev.comment ? (
                    <p className="text-sm text-muted-foreground">{rev.comment}</p>
                  ) : null}
                </CardContent>
              </Card>
            ))}
            {reviewsData?.meta ? (
              <PaginationBar
                meta={reviewsData.meta}
                onPageChange={setReviewPage}
              />
            ) : null}
          </div>
        )}
      </section>
    </div>
  );
}
