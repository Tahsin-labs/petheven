'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Minus, Plus, Trash2 } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { TableSkeleton } from '@/components/common/LoadingSkeleton';
import { PageHeader } from '@/components/common/PageHeader';
import { PriceText } from '@/components/common/PriceText';
import { RoleGuard } from '@/components/common/RoleGuard';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { cartService } from '@/services/cart.service';
import { ApiError } from '@/types';

function CartContent() {
  const queryClient = useQueryClient();
  const [confirmClear, setConfirmClear] = useState(false);

  const { data: cart, isLoading, isError, refetch } = useQuery({
    queryKey: ['cart'],
    queryFn: cartService.get,
  });

  const updateMutation = useMutation({
    mutationFn: ({ productId, quantity }: { productId: string; quantity: number }) =>
      cartService.updateItem(productId, quantity),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['cart'] });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Failed to update cart');
    },
  });

  const removeMutation = useMutation({
    mutationFn: (productId: string) => cartService.removeItem(productId),
    onSuccess: () => {
      toast.success('Item removed');
      void queryClient.invalidateQueries({ queryKey: ['cart'] });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Failed to remove item');
    },
  });

  const clearMutation = useMutation({
    mutationFn: cartService.clear,
    onSuccess: () => {
      toast.success('Cart cleared');
      setConfirmClear(false);
      void queryClient.invalidateQueries({ queryKey: ['cart'] });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Failed to clear cart');
    },
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <PageHeader
        title="Shopping Cart"
        description="Review your items before checkout."
        action={
          cart && cart.items.length > 0 ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setConfirmClear(true)}
            >
              Clear Cart
            </Button>
          ) : null
        }
      />

      {isLoading ? (
        <TableSkeleton rows={3} />
      ) : isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : !cart || cart.items.length === 0 ? (
        <EmptyState
          title="Your cart is empty"
          description="Add some pet supplies to get started."
          action={
            <Link href="/products">
              <Button>Browse Products</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            {cart.items.map((item) => (
              <Card key={item.productId}>
                <CardContent className="flex items-center gap-4 p-4">
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-md bg-muted">
                    {item.image ? (
                      <Image
                        src={item.image}
                        alt={item.title}
                        fill
                        className="object-cover"
                        sizes="80px"
                      />
                    ) : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/products/${item.productId}`}
                      className="line-clamp-1 font-semibold hover:text-primary"
                    >
                      {item.title}
                    </Link>
                    <p className="text-sm text-muted-foreground">
                      <PriceText amount={item.unitPrice} /> each
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-7 w-7"
                        disabled={item.quantity <= 1 || updateMutation.isPending}
                        onClick={() =>
                          updateMutation.mutate({
                            productId: item.productId,
                            quantity: item.quantity - 1,
                          })
                        }
                      >
                        <Minus className="h-3 w-3" />
                      </Button>
                      <span className="w-8 text-center text-sm">
                        {item.quantity}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-7 w-7"
                        disabled={
                          item.quantity >= item.stock || updateMutation.isPending
                        }
                        onClick={() =>
                          updateMutation.mutate({
                            productId: item.productId,
                            quantity: item.quantity + 1,
                          })
                        }
                      >
                        <Plus className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <PriceText amount={item.lineTotal} className="font-bold" />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Remove item"
                      disabled={removeMutation.isPending}
                      onClick={() => removeMutation.mutate(item.productId)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card className="h-fit">
            <CardContent className="space-y-4 p-6">
              <h2 className="text-lg font-semibold">Order Summary</h2>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">
                  Items ({cart.totalItems})
                </span>
                <PriceText amount={cart.subtotal} className="font-semibold" />
              </div>
              <Link href="/checkout" className="block">
                <Button className="w-full" size="lg">
                  Proceed to Checkout
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      )}

      <ConfirmDialog
        open={confirmClear}
        onOpenChange={setConfirmClear}
        title="Clear shopping cart?"
        description="This will remove all items from your cart."
        confirmLabel="Clear Cart"
        isLoading={clearMutation.isPending}
        onConfirm={() => clearMutation.mutate()}
      />
    </div>
  );
}

export default function CartPage() {
  return (
    <RoleGuard roles={['USER']}>
      <CartContent />
    </RoleGuard>
  );
}
