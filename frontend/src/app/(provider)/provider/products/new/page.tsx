'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { ImageUploader } from '@/components/common/ImageUploader';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { categoryService } from '@/services/category.service';
import { productService } from '@/services/product.service';
import { ApiError } from '@/types';

const schema = z.object({
  title: z.string().trim().min(3, 'Title must be 3–120 chars').max(120),
  description: z.string().trim().min(10, 'Description min 10 chars'),
  price: z.coerce.number().positive('Price must be > 0'),
  stock: z.coerce.number().int().min(0, 'Stock must be >= 0'),
  categoryId: z.string().uuid('Select a category'),
});

type FormValues = z.infer<typeof schema>;

export default function NewProductPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [files, setFiles] = useState<File[]>([]);

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: categoryService.list,
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema) as never,
  });

  const createMutation = useMutation({
    mutationFn: (vals: FormValues) => {
      if (files.length < 1 || files.length > 5) {
        throw new Error('Please upload 1 to 5 images');
      }
      const fd = new FormData();
      fd.append('title', vals.title);
      fd.append('description', vals.description);
      fd.append('price', String(vals.price));
      fd.append('stock', String(vals.stock));
      fd.append('categoryId', vals.categoryId);
      files.forEach((f) => fd.append('images', f));
      return productService.createProvider(fd);
    },
    onSuccess: () => {
      toast.success('Product created');
      void queryClient.invalidateQueries({ queryKey: ['provider-products'] });
      router.push('/provider/products');
    },
    onError: (err) => {
      toast.error(err instanceof ApiError || err instanceof Error ? err.message : 'Failed');
    },
  });

  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader title="Add Product" />
      <Card>
        <CardContent className="pt-6">
          <form
            onSubmit={handleSubmit((vals) => createMutation.mutate(vals))}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="title">Title</Label>
              <Input id="title" {...register('title')} />
              {errors.title ? (
                <p className="text-xs text-destructive">{errors.title.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="description">Description</Label>
              <Textarea id="description" rows={4} {...register('description')} />
              {errors.description ? (
                <p className="text-xs text-destructive">
                  {errors.description.message}
                </p>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="price">Price (BDT)</Label>
                <Input id="price" type="number" step="0.01" {...register('price')} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="stock">Stock</Label>
                <Input id="stock" type="number" {...register('stock')} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="categoryId">Category</Label>
                <select
                  id="categoryId"
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm"
                  {...register('categoryId')}
                >
                  <option value="">Select...</option>
                  {categories?.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Product Images (1–5)</Label>
              <ImageUploader files={files} onChange={setFiles} maxFiles={5} maxSizeMb={5} />
            </div>

            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending ? 'Creating...' : 'Create Product'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
