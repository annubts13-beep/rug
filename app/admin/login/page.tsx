import { redirect } from 'next/navigation'
import { getSession } from '@/lib/services/auth'
import LoginForm from './LoginForm'
import '../admin.css'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Admin login · Concord Rug Gallery', robots: { index: false } }

export default async function LoginPage() {
  if (await getSession()) redirect('/admin')
  return <LoginForm />
}
