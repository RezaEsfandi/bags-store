'use client'
import { useLilaStore } from '@/store/lila-store'
import { useAuthStore } from '@/store/authStore'
import { useHydrated } from '@/lib/use-hydrated'
export function ShoppingNotice(){
 const hydrated=useHydrated()
 const {error,syncing,accountId,syncAccount}=useLilaStore(),user=useAuthStore(s=>s.user),authenticated=useAuthStore(s=>s.isAuthenticated)
 if(!hydrated)return null
 if(syncing)return <p className="muted-copy" role="status">در حال همگام‌سازی انتخاب‌ها با حساب شما…</p>
 if(!error&&(!authenticated||accountId===Number(user?.id)))return null
 return <div className="demo-notice" role="alert"><p>{error||'سبد و علاقه‌مندی‌ها هنوز با حساب هماهنگ نشده‌اند.'}</p>{authenticated&&user&&<button className="lila-button button-outline button-sm" onClick={()=>void syncAccount(Number(user.id))}>همگام‌سازی دوباره</button>}</div>
}
