import { useEffect, useState } from 'react'
import { apiClient } from '../utils/api'

type StaffUser = { id: number; mobile: string; email: string; full_name: string; roles: string[]; is_active: boolean; is_superuser: boolean }
const roles = ['orders', 'inventory', 'content']
const labels: Record<string, string> = { orders: 'سفارش و مشتری', inventory: 'کالا و موجودی', content: 'محتوا و پیام‌ها' }

export default function Staff() {
  const [items, setItems] = useState<StaffUser[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState({ mobile: '', email: '', full_name: '', password: '', roles: [] as string[] })
  async function load() {
    try { const { data } = await apiClient.get('/auth/admin/staff/'); setItems(data.results || data) }
    catch { setError('دریافت کارکنان ناموفق بود.') }
  }
  useEffect(() => { load() }, [])
  async function update(user: StaffUser, changes: Partial<StaffUser>) {
    setBusy(true); setError('')
    try { await apiClient.patch(`/auth/admin/staff/${user.id}/`, changes); await load() }
    catch { setError('ذخیره دسترسی ناموفق بود.') }
    finally { setBusy(false) }
  }
  return <div className="space-y-6 p-6" dir="rtl">
    <h1 className="text-2xl font-bold">کارکنان و دسترسی</h1>
    <p>فقط مدیر اصلی می‌تواند کارکنان را مدیریت کند. هر نقش فقط به بخش‌های مربوط به خود دسترسی دارد. حساب بدون نقش به بخش مدیریت دسترسی ندارد.</p>
    {error && <p role="alert" className="text-red-700">{error}</p>}
    <form className="rounded-xl bg-white p-5 space-y-4" onSubmit={async event => {
      event.preventDefault(); setBusy(true); setError('')
      try { await apiClient.post('/auth/admin/staff/', form); setForm({ mobile: '', email: '', full_name: '', password: '', roles: [] }); await load() }
      catch (err: any) { setError(JSON.stringify(err.response?.data || 'ایجاد کارمند ناموفق بود.')) }
      finally { setBusy(false) }
    }}>
      <h2 className="font-bold">افزودن کارمند</h2>
      <div className="grid gap-3 md:grid-cols-2">
        {(['full_name', 'mobile', 'email', 'password'] as const).map(key => <label key={key} className="space-y-1">
          <span>{{ full_name: 'نام', mobile: 'موبایل', email: 'ایمیل ورود', password: 'رمز اولیه قوی' }[key]}</span>
          <input className="border rounded p-2 block w-full" type={key === 'password' ? 'password' : key === 'email' ? 'email' : 'text'} required value={form[key]} autoComplete={key === 'password' ? 'new-password' : 'off'} onChange={e => setForm({ ...form, [key]: e.target.value })} />
        </label>)}
      </div>
      <div className="flex gap-4">{roles.map(role => <label key={role}><input type="checkbox" checked={form.roles.includes(role)} onChange={e => setForm({ ...form, roles: e.target.checked ? [...form.roles, role] : form.roles.filter(r => r !== role) })} /> {labels[role]}</label>)}</div>
      <button disabled={busy} className="bg-primary-600 text-white rounded px-4 py-2">ایجاد حساب</button>
    </form>
    <div className="space-y-3">{items.map(user => <div key={user.id} className="bg-white rounded-xl p-5 space-y-3">
      <p className="font-bold">{user.full_name || user.mobile} — {user.email} {user.is_superuser && '(مدیر اصلی)'}</p>
      {!user.is_superuser && <div className="flex flex-wrap gap-4">
        {roles.map(role => <label key={role}><input disabled={busy} type="checkbox" checked={user.roles.includes(role)} onChange={e => update(user, { roles: e.target.checked ? [...user.roles, role] : user.roles.filter(r => r !== role) })} /> {labels[role]}</label>)}
        <label><input disabled={busy} type="checkbox" checked={user.is_active} onChange={e => update(user, { is_active: e.target.checked })} /> حساب فعال</label>
      </div>}
    </div>)}</div>
  </div>
}
