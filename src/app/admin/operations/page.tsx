import { getSessionUser } from '@/lib/auth';
import Operations from './ui';

export default async function AdminOperationsPage() {
  const user = await getSessionUser();
  return <Operations adminName={user?.fullName ?? 'Administrátor'} />;
}
