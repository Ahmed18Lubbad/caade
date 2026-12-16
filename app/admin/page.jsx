import AdminPanel from './AdminPanel';
import { readContentPayload } from '../../src/lib/content';

export const metadata = {
  title: 'إدارة محتوى الموقع',
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const initialPayload = await readContentPayload();
  const config = {
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || '',
    supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
    adminEmail: process.env.NEXT_PUBLIC_CMS_ADMIN_EMAIL || '',
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL || '',
  };
  return <AdminPanel initialPayload={initialPayload} initialConfig={config} />;
}
