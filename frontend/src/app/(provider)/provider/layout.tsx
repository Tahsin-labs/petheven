'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { RoleGuard } from '@/components/common/RoleGuard';
import { cn } from '@/lib/utils';

const LINKS = [
  { href: '/provider', label: 'Dashboard' },
  { href: '/provider/products', label: 'Products' },
  { href: '/provider/orders', label: 'Orders' },
  { href: '/provider/profile', label: 'Profile' },
];

export default function ProviderLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <RoleGuard roles={['PROVIDER']}>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex gap-2 overflow-x-auto border-b pb-3">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={cn(
                'rounded-md px-3 py-1.5 text-sm font-medium',
                pathname === l.href
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted'
              )}
            >
              {l.label}
            </Link>
          ))}
        </div>
        {children}
      </div>
    </RoleGuard>
  );
}
