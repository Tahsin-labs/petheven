'use client';

import { useQuery } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import { ErrorState } from '@/components/common/ErrorState';
import { PageHeader } from '@/components/common/PageHeader';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDate } from '@/lib/format';
import { adminService } from '@/services/admin.service';

export default function AdminUserDetailsPage() {
  const { id } = useParams<{ id: string }>();

  const { data: user, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-user', id],
    queryFn: () => adminService.getUserById(id),
  });

  if (isLoading) return <Skeleton className="h-64 w-full" />;
  if (isError || !user) return <ErrorState onRetry={() => void refetch()} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title={user.name}
        description={user.email}
        action={
          <div className="flex gap-2">
            <Badge variant="secondary">{user.role}</Badge>
            <Badge variant={user.isBlocked ? 'destructive' : 'outline'}>
              {user.isBlocked ? 'Blocked' : 'Active'}
            </Badge>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Profile Info</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <Avatar className="h-14 w-14">
              <AvatarImage src={user.avatarUrl || undefined} />
              <AvatarFallback>
                {user.name.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <p>
              <span className="text-muted-foreground">Phone:</span>{' '}
              {user.phone || '—'}
            </p>
            <p>
              <span className="text-muted-foreground">Address:</span>{' '}
              {user.address || '—'}
            </p>
            {user.businessName ? (
              <p>
                <span className="text-muted-foreground">Business:</span>{' '}
                {user.businessName}
              </p>
            ) : null}
            <p>
              <span className="text-muted-foreground">Joined:</span>{' '}
              {formatDate(user.createdAt)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Stats</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {Object.entries(user.stats || {}).map(([k, v]) => (
              <div key={k} className="flex justify-between">
                <span className="capitalize text-muted-foreground">{k}</span>
                <span className="font-semibold">
                  {typeof v === 'object' ? JSON.stringify(v) : String(v)}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
