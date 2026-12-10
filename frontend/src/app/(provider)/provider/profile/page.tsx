import { PageHeader } from '@/components/common/PageHeader';
import { ProfileSettings } from '@/components/common/ProfileSettings';

export default function ProviderProfilePage() {
  return (
    <div className="max-w-2xl">
      <PageHeader title="Provider Profile" />
      <ProfileSettings />
    </div>
  );
}
