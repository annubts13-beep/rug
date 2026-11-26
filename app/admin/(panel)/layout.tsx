import { redirect } from 'next/navigation'
import { getSession } from '@/lib/services/auth'
import AdminShell from './AdminShell'
import '../admin.css'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Admin · Concord Rug Gallery', robots: { index: false } }

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession()
  if (!session) redirect('/admin/login')
  return <AdminShell email={session.email}>{children}</AdminShell>
}
