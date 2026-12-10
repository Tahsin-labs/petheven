import Image from 'next/image';
import Link from 'next/link';
import { PriceText } from '@/components/common/PriceText';
import { Rating } from '@/components/common/Rating';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Product } from '@/types';

export function ProductCard({ product }: { product: Product }) {
  const imageUrl = product.images?.[0]?.url;

  return (
    <Link href={`/products/${product.id}`} className="group block">
      <Card className="h-full overflow-hidden transition-shadow hover:shadow-md">
        <div className="relative aspect-square w-full bg-muted">
          {imageUrl ? (
            <Image
              src={imageUrl}
              alt={product.title}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
              className="object-cover transition-transform group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
              No image
            </div>
          )}
          <Badge
            variant={product.stock > 0 ? 'secondary' : 'destructive'}
            className="absolute right-2 top-2"
          >
            {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
          </Badge>
        </div>
        <CardContent className="space-y-2 p-4">
          <h3 className="line-clamp-1 font-semibold group-hover:text-primary">
            {product.title}
          </h3>
          <p className="text-xs text-muted-foreground">
            {product.provider?.businessName || product.provider?.name || 'Seller'}
          </p>
          <div className="flex items-center justify-between pt-1">
            <PriceText amount={product.price} className="font-bold" />
            <Rating value={product.avgRating} count={product.ratingCount} />
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
