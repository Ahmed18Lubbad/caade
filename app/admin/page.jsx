import AdminPanel from './_components/AdminPanel';
import { getAdminPageData } from '../../src/features/site/data/page-data';

export const metadata = {
  title: 'إدارة محتوى الموقع',
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const { initialPayload, initialConfig } = await getAdminPageData();
  return <AdminPanel initialPayload={initialPayload} initialConfig={initialConfig} />;
}
