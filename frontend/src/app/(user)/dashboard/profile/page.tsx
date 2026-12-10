import { PageHeader } from '@/components/common/PageHeader';
import { ProfileSettings } from '@/components/common/ProfileSettings';

export default function UserProfilePage() {
  return (
    <div className="max-w-2xl">
      <PageHeader title="Profile" description="Manage your account settings." />
      <ProfileSettings />
    </div>
  );
}
