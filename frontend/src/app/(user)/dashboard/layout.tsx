'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { RoleGuard } from '@/components/common/RoleGuard';
import { cn } from '@/lib/utils';

const LINKS = [
  { href: '/dashboard', label: 'Overview' },
  { href: '/dashboard/orders', label: 'My Orders' },
  { href: '/dashboard/profile', label: 'Profile' },
];

export default function UserDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <RoleGuard roles={['USER']}>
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
