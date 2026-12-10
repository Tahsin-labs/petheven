'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import Image from 'next/image';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ErrorState } from '@/components/common/ErrorState';
import { ImageUploader } from '@/components/common/ImageUploader';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { categoryService } from '@/services/category.service';
import { productService } from '@/services/product.service';
import { ApiError } from '@/types';

export default function EditProductPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [removeImageIds, setRemoveImageIds] = useState<string[]>([]);
  const [newFiles, setNewFiles] = useState<File[]>([]);

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: categoryService.list,
  });

  const { data: product, isLoading, isError, refetch } = useQuery({
    queryKey: ['product', id],
    queryFn: () => productService.getPublicById(id),
  });

  const updateMutation = useMutation({
    mutationFn: () => {
      const fd = new FormData();
      fd.append('title', title || product?.title || '');
      fd.append('description', description || product?.description || '');
      fd.append('price', price || String(product?.price || ''));
      fd.append('stock', stock || String(product?.stock ?? ''));
      fd.append('categoryId', categoryId || product?.categoryId || '');
      if (removeImageIds.length > 0) {
        fd.append('removeImageIds', JSON.stringify(removeImageIds));
      }
      newFiles.forEach((f) => fd.append('images', f));
      return productService.updateProvider(id, fd);
    },
    onSuccess: () => {
      toast.success('Product updated');
      void queryClient.invalidateQueries({ queryKey: ['provider-products'] });
      void queryClient.invalidateQueries({ queryKey: ['product', id] });
      router.push('/provider/products');
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Update failed');
    },
  });

  if (isLoading) return <Skeleton className="h-64 w-full" />;
  if (isError || !product) return <ErrorState onRetry={() => void refetch()} />;

  const existingImages = (product.images || []).filter(
    (img) => !removeImageIds.includes(img.publicId)
  );
  const maxNew = Math.max(0, 5 - existingImages.length);

  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader title="Edit Product" />
      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="space-y-1.5">
            <Label htmlFor="e-title">Title</Label>
            <Input
              id="e-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="e-desc">Description</Label>
            <Textarea
              id="e-desc"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="e-price">Price</Label>
              <Input
                id="e-price"
                type="number"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="e-stock">Stock</Label>
              <Input
                id="e-stock"
                type="number"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="e-cat">Category</Label>
              <select
                id="e-cat"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm"
              >
                {categories?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Existing Images</Label>
            <div className="flex flex-wrap gap-3">
              {existingImages.map((img) => (
                <div
                  key={img.publicId}
                  className="relative h-20 w-20 overflow-hidden rounded-md border"
                >
                  <Image
                    src={img.url}
                    alt="Product"
                    fill
                    className="object-cover"
                    sizes="80px"
                  />
                  <button
                    type="button"
                    aria-label="Remove image"
                    onClick={() =>
                      setRemoveImageIds((prev) => [...prev, img.publicId])
                    }
                    className="absolute right-1 top-1 rounded-full bg-background/80 p-0.5"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Add New Images (max {maxNew})</Label>
            <ImageUploader
              files={newFiles}
              onChange={setNewFiles}
              maxFiles={maxNew}
              maxSizeMb={5}
            />
          </div>

          <Button
            disabled={updateMutation.isPending}
            onClick={() => updateMutation.mutate()}
          >
            {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
