'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { TableSkeleton } from '@/components/common/LoadingSkeleton';
import { PageHeader } from '@/components/common/PageHeader';
import { PaginationBar } from '@/components/common/PaginationBar';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { adminService } from '@/services/admin.service';
import { ApiError } from '@/types';

export default function AdminUsersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [isBlocked, setIsBlocked] = useState('');
  const [page, setPage] = useState(1);
  const [toggleTarget, setToggleTarget] = useState<{
    id: string;
    name: string;
    nextBlocked: boolean;
  } | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-users', search, role, isBlocked, page],
    queryFn: () =>
      adminService.listUsers({
        search: search || undefined,
        role: role || undefined,
        isBlocked: isBlocked || undefined,
        page,
        limit: 10,
      }),
  });

  const blockMutation = useMutation({
    mutationFn: ({ id, blocked }: { id: string; blocked: boolean }) =>
      adminService.updateUserStatus(id, blocked),
    onSuccess: () => {
      toast.success('User status updated');
      setToggleTarget(null);
      void queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Update failed');
    },
  });

  const users = data?.data || [];

  return (
    <div className="space-y-6">
      <PageHeader title="Users" description="Manage platform users and access." />

      <div className="flex flex-wrap gap-3">
        <Input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search name or email..."
          className="max-w-xs"
        />
        <select
          value={role}
          onChange={(e) => {
            setRole(e.target.value);
            setPage(1);
          }}
          className="h-9 rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="">All Roles</option>
          <option value="USER">USER</option>
          <option value="PROVIDER">PROVIDER</option>
          <option value="ADMIN">ADMIN</option>
        </select>
        <select
          value={isBlocked}
          onChange={(e) => {
            setIsBlocked(e.target.value);
            setPage(1);
          }}
          className="h-9 rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="">All Status</option>
          <option value="false">Active</option>
          <option value="true">Blocked</option>
        </select>
      </div>

      {isLoading ? (
        <TableSkeleton rows={5} />
      ) : isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : users.length === 0 ? (
        <EmptyState title="No users found" />
      ) : (
        <>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Blocked</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell className="font-medium">
                      <Link
                        href={`/admin/users/${u.id}`}
                        className="hover:text-primary hover:underline"
                      >
                        {u.name}
                      </Link>
                    </TableCell>
                    <TableCell>{u.email}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{u.role}</Badge>
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={u.isBlocked}
                        disabled={u.role === 'ADMIN'}
                        onCheckedChange={(checked) =>
                          setToggleTarget({
                            id: u.id,
                            name: u.name,
                            nextBlocked: checked,
                          })
                        }
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          {data?.meta ? (
            <PaginationBar meta={data.meta} onPageChange={setPage} />
          ) : null}
        </>
      )}

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        onOpenChange={(o) => !o && setToggleTarget(null)}
        title={
          toggleTarget?.nextBlocked
            ? `Block ${toggleTarget.name}?`
            : `Unblock ${toggleTarget?.name}?`
        }
        description={
          toggleTarget?.nextBlocked
            ? 'Blocked users cannot log in and their refresh tokens are revoked.'
            : 'The user will be able to log in again.'
        }
        isLoading={blockMutation.isPending}
        onConfirm={() =>
          toggleTarget &&
          blockMutation.mutate({
            id: toggleTarget.id,
            blocked: toggleTarget.nextBlocked,
          })
        }
      />
    </div>
  );
}
