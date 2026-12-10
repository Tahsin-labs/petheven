'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { TableSkeleton } from '@/components/common/LoadingSkeleton';
import { PageHeader } from '@/components/common/PageHeader';
import { PriceText } from '@/components/common/PriceText';
import { RoleGuard } from '@/components/common/RoleGuard';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { cartService } from '@/services/cart.service';
import { checkoutService } from '@/services/checkout.service';
import { ApiError } from '@/types';

const shippingSchema = z.object({
  shippingName: z.string().trim().min(2, 'Name is required'),
  shippingPhone: z.string().trim().min(6, 'Phone is required'),
  shippingAddress: z.string().trim().min(5, 'Address is required'),
  shippingCity: z.string().trim().min(2, 'City is required'),
});

type ShippingValues = z.infer<typeof shippingSchema>;

function CheckoutContent() {
  const { user } = useAuth();
  const { data: cart, isLoading, isError, refetch } = useQuery({
    queryKey: ['cart'],
    queryFn: cartService.get,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ShippingValues>({
    resolver: zodResolver(shippingSchema),
    defaultValues: {
      shippingName: user?.name || '',
      shippingPhone: user?.phone || '',
      shippingAddress: user?.address || '',
      shippingCity: 'Dhaka',
    },
  });

  useEffect(() => {
    if (user) {
      reset({
        shippingName: user.name || '',
        shippingPhone: user.phone || '',
        shippingAddress: user.address || '',
        shippingCity: 'Dhaka',
      });
    }
  }, [user, reset]);

  const checkoutMutation = useMutation({
    mutationFn: checkoutService.checkout,
    onSuccess: (data) => {
      window.location.href = data.gatewayUrl;
    },
    onError: (err) => {
      toast.error(
        err instanceof ApiError
          ? err.message
          : 'Checkout failed. Please try again.'
      );
    },
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <PageHeader title="Checkout" description="Enter shipping details and pay." />

      {isLoading ? (
        <TableSkeleton rows={4} />
      ) : isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : !cart || cart.items.length === 0 ? (
        <EmptyState
          title="Your cart is empty"
          action={
            <Link href="/products">
              <Button>Browse Products</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Shipping Information</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                id="checkout-form"
                onSubmit={handleSubmit((vals) => checkoutMutation.mutate(vals))}
                className="space-y-4"
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="shippingName">Full Name</Label>
                    <Input id="shippingName" {...register('shippingName')} />
                    {errors.shippingName ? (
                      <p className="text-xs text-destructive">
                        {errors.shippingName.message}
                      </p>
                    ) : null}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="shippingPhone">Phone</Label>
                    <Input id="shippingPhone" {...register('shippingPhone')} />
                    {errors.shippingPhone ? (
                      <p className="text-xs text-destructive">
                        {errors.shippingPhone.message}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="shippingAddress">Address</Label>
                  <Input id="shippingAddress" {...register('shippingAddress')} />
                  {errors.shippingAddress ? (
                    <p className="text-xs text-destructive">
                      {errors.shippingAddress.message}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="shippingCity">City</Label>
                  <Input id="shippingCity" {...register('shippingCity')} />
                  {errors.shippingCity ? (
                    <p className="text-xs text-destructive">
                      {errors.shippingCity.message}
                    </p>
                  ) : null}
                </div>
              </form>
            </CardContent>
          </Card>

          <Card className="h-fit">
            <CardHeader>
              <CardTitle>Order Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2 text-sm">
                {cart.items.map((item) => (
                  <div key={item.productId} className="flex justify-between gap-2">
                    <span className="line-clamp-1 text-muted-foreground">
                      {item.title} × {item.quantity}
                    </span>
                    <PriceText amount={item.lineTotal} />
                  </div>
                ))}
              </div>
              <div className="flex justify-between border-t pt-3 font-semibold">
                <span>Total</span>
                <PriceText amount={cart.subtotal} className="text-primary" />
              </div>
              <Button
                type="submit"
                form="checkout-form"
                className="w-full"
                size="lg"
                disabled={checkoutMutation.isPending}
              >
                {checkoutMutation.isPending
                  ? 'Redirecting to SSLCommerz...'
                  : 'Pay with SSLCommerz'}
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <RoleGuard roles={['USER']}>
      <CheckoutContent />
    </RoleGuard>
  );
}
