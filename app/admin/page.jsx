import AdminPanel from './AdminPanel';

export const metadata = {
  title: 'إدارة محتوى الموقع',
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminPanel />;
}
