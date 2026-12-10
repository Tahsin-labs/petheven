'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { authService } from '@/services/auth.service';
import { getRoleHomePath } from '@/store/auth';
import { ApiError } from '@/types';

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters'),
  email: z.string().trim().email('Invalid email'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Za-z]/, 'Password must contain at least one letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  phone: z.string().trim().optional(),
  address: z.string().trim().optional(),
  role: z.enum(['USER', 'PROVIDER']),
  businessName: z.string().trim().optional(),
});

type RegisterFormValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const { user, isAuthenticated, isBootstrapping } = useAuth();

  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { role: 'USER' },
  });

  const selectedRole = watch('role');

  useEffect(() => {
    if (!isBootstrapping && isAuthenticated && user) {
      router.replace(getRoleHomePath(user.role));
    }
  }, [isBootstrapping, isAuthenticated, user, router]);

  const onSubmit = async (values: RegisterFormValues) => {
    try {
      await authService.register({
        ...values,
        phone: values.phone || undefined,
        address: values.address || undefined,
        businessName:
          values.role === 'PROVIDER'
            ? values.businessName || undefined
            : undefined,
      });
      toast.success('Account created! Please sign in.');
      router.push('/login');
    } catch (err) {
      if (err instanceof ApiError) {
        err.errors?.forEach((e) => {
          if (e.path in values) {
            setError(e.path as keyof RegisterFormValues, {
              message: e.message,
            });
          }
        });
        toast.error(err.message);
      } else {
        toast.error('Registration failed');
      }
    }
  };

  return (
    <div className="mx-auto flex min-h-[80vh] max-w-md items-center px-4 py-12">
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="text-2xl">Create Account</CardTitle>
          <CardDescription>
            Join PetHaven as a customer or a pet-supply provider.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="role">Account Type</Label>
              <select
                id="role"
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs"
                {...register('role')}
              >
                <option value="USER">Customer (USER)</option>
                <option value="PROVIDER">Seller (PROVIDER)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="name">Full Name</Label>
              <Input id="name" placeholder="Karim" {...register('name')} />
              {errors.name ? (
                <p className="text-xs text-destructive">
                  {errors.name.message}
                </p>
              ) : null}
            </div>

            {selectedRole === 'PROVIDER' ? (
              <div className="space-y-1.5">
                <Label htmlFor="businessName">Business Name (Optional)</Label>
                <Input
                  id="businessName"
                  placeholder="Rahim Pet Store"
                  {...register('businessName')}
                />
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                {...register('email')}
              />
              {errors.email ? (
                <p className="text-xs text-destructive">
                  {errors.email.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="Min 8 chars, letter + number"
                {...register('password')}
              />
              {errors.password ? (
                <p className="text-xs text-destructive">
                  {errors.password.message}
                </p>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="phone">Phone (Optional)</Label>
                <Input id="phone" placeholder="017..." {...register('phone')} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="address">Address (Optional)</Label>
                <Input
                  id="address"
                  placeholder="Dhaka"
                  {...register('address')}
                />
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Creating account...' : 'Register'}
            </Button>
          </form>

          <p className="mt-4 text-center text-sm text-muted-foreground">
            Already have an account?{' '}
            <Link href="/login" className="text-primary hover:underline">
              Sign In
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
