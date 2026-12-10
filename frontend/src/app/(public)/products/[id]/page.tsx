import type { Metadata } from 'next';
import { ProductDetailsClient } from './ProductDetailsClient';

const apiProxyTarget =
  process.env.API_PROXY_TARGET || 'http://localhost:5000';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  try {
    const res = await fetch(`${apiProxyTarget}/api/v1/products/${id}`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return { title: 'Product | PetHaven' };
    const json = (await res.json()) as {
      data?: { title?: string; description?: string };
    };
    return {
      title: `${json.data?.title || 'Product'} | PetHaven`,
      description: json.data?.description?.slice(0, 150),
    };
  } catch {
    return { title: 'Product | PetHaven' };
  }
}

export default async function ProductDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ProductDetailsClient id={id} />;
}
