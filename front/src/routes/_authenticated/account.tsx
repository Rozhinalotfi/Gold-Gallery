import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { User, MapPin, Package, LogOut, Plus, Trash2 } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { authAPI, orderAPI, type DjangoAddress, type DjangoOrder } from "@/api/services";
import { formatPrice, toFa } from "@/lib/format";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/account")({
  head: () => ({ meta: [{ title: "حساب کاربری | گالری طلا" }] }),
  component: AccountPage,
});

type Tab = "profile" | "orders" | "addresses";

function AccountPage() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>("profile");

  const handleLogout = async () => {
    await signOut();
    navigate({ to: "/" });
  };

  return (
    <div className="pt-32 pb-24 px-6 md:px-10 max-w-6xl mx-auto">
      <div className="mb-12">
        <div className="font-serif-en text-[11px] text-gold mb-3">MY ACCOUNT</div>
        <h1 className="text-3xl md:text-4xl font-light">حساب کاربری</h1>
        <p className="text-sm text-muted-foreground mt-2" dir="ltr">{user?.phone}</p>
      </div>
      <div className="grid md:grid-cols-[240px_1fr] gap-8">
        <aside className="lux-card p-4 h-fit">
          <nav className="space-y-1">
            {(["profile","orders","addresses"] as Tab[]).map((t) => (
              <button key={t} onClick={() => setTab(t)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm transition-colors ${tab===t?"bg-gold-soft/30 text-gold":"hover:text-gold"}`}>
                {t==="profile"&&<User className="w-4 h-4"/>}
                {t==="orders"&&<Package className="w-4 h-4"/>}
                {t==="addresses"&&<MapPin className="w-4 h-4"/>}
                {t==="profile"?"اطلاعات شخصی":t==="orders"?"سفارش‌ها":"آدرس‌ها"}
              </button>
            ))}
            <button onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-muted-foreground hover:text-destructive">
              <LogOut className="w-4 h-4"/>خروج
            </button>
          </nav>
        </aside>
        <div className="lux-card p-6 md:p-8 min-h-[400px]">
          {tab==="profile"   && <ProfileTab />}
          {tab==="orders"    && <OrdersTab />}
          {tab==="addresses" && <AddressesTab />}
        </div>
      </div>
    </div>
  );
}

function ProfileTab() {
  const { user } = useAuth();
  const [form, setForm]     = useState({ first_name: "", last_name: "" });
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (user) setForm({ first_name: user.first_name, last_name: user.last_name }); }, [user]);
  const save = async () => {
    setSaving(true);
    try { await authAPI.updateProfile(form); toast.success("ذخیره شد"); }
    catch { toast.error("ذخیره ناموفق"); }
    finally { setSaving(false); }
  };
  return (
    <div className="space-y-6 max-w-xl">
      <h2 className="text-xl font-light">اطلاعات شخصی</h2>
      <div className="grid sm:grid-cols-2 gap-4">
        <FF label="نام" value={form.first_name} onChange={(v)=>setForm({...form,first_name:v})}/>
        <FF label="نام خانوادگی" value={form.last_name} onChange={(v)=>setForm({...form,last_name:v})}/>
        <FF label="شماره موبایل" value={user?.phone??""} onChange={()=>{}} type="tel"/>
      </div>
      <p className="text-xs text-muted-foreground">شماره موبایل قابل تغییر نیست.</p>
      <button onClick={save} disabled={saving}
        className="bg-foreground text-ivory px-6 py-2.5 text-sm hover:bg-gold-deep disabled:opacity-50">
        {saving?"در حال ذخیره...":"ذخیره تغییرات"}
      </button>
    </div>
  );
}

function OrdersTab() {
  const [orders, setOrders] = useState<DjangoOrder[]|null>(null);
  useEffect(()=>{
    orderAPI.getAll().then(r=>setOrders(r.data)).catch(()=>setOrders([]));
  },[]);
  const statusLabel=(s:string)=>({pending:"در انتظار پرداخت",paid:"پرداخت شده",processing:"در حال پردازش",shipped:"ارسال شده",delivered:"تحویل شده",cancelled:"لغو شده"}[s]??s);
  if(!orders) return <p className="text-sm text-muted-foreground">در حال بارگذاری...</p>;
  if(!orders.length) return (
    <div className="text-center py-16">
      <Package className="w-12 h-12 mx-auto text-muted-foreground/40 mb-4" strokeWidth={1}/>
      <h2 className="text-lg font-light mb-2">هنوز سفارشی ثبت نکرده‌اید</h2>
      <Link to="/collections" className="inline-block bg-foreground text-ivory px-6 py-2.5 text-sm hover:bg-gold-deep mt-4">مشاهدهمحصولات</Link>
    </div>
  );
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-light mb-4">سفارش‌های شما</h2>
      {orders.map(o=>(
        <div key={o.id} className="border border-border p-5 hover:border-gold transition-colors">
          <div className="flex flex-wrap justify-between gap-3 mb-3">
            <div><div className="text-xs text-muted-foreground">شماره سفارش</div><div className="font-serif-en text-sm text-gold mt-1">#{o.id}</div></div>
            <div className="text-left">
              <div className="text-xs text-muted-foreground">{new Date(o.created_at).toLocaleDateString("fa-IR")}</div>
              <div className="text-xs text-gold mt-1">{statusLabel(o.status)}</div>
            </div>
          </div>
          <div className="border-t border-border pt-3 space-y-1">
            {o.items.map((it,i)=>(
              <div key={i} className="flex justify-between text-sm">
                <span>{it.product_name} × {toFa(it.quantity)}</span>
                <span className="text-muted-foreground">{formatPrice(it.subtotal)}</span>
              </div>
            ))}
          </div>
          <div className="border-t border-border mt-3 pt-3 flex justify-between text-sm">
            <span className="text-muted-foreground">مجموع</span>
            <span className="text-gold">{formatPrice(o.total_price)}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

function AddressesTab() {
  const [addresses, setAddresses] = useState<DjangoAddress[]|null>(null);
  const [showForm, setShowForm]   = useState(false);
  const [form, setForm] = useState({title:"",province:"",city:"",detail:"",postal_code:""});
  const load = ()=>authAPI.getAddresses().then(r=>setAddresses(r.data)).catch(()=>setAddresses([]));
  useEffect(()=>{load();},[]);
  const add = async()=>{
    if(!form.title||!form.city||!form.detail||!form.postal_code) return toast.error("همه فیلدها الزامی است");
    try {
      await authAPI.addAddress({...form,province:form.province||form.city,is_default:!(addresses?.length)});
      toast.success("آدرس افزوده شد"); setShowForm(false);
      setForm({title:"",province:"",city:"",detail:"",postal_code:""}); load();
    } catch { toast.error("افزودن ناموفق"); }
  };
  const remove=async(id:number)=>{
    try { await authAPI.deleteAddress(id); toast.success("حذف شد"); load(); }
    catch { toast.error("حذف ناموفق"); }
  };
  if(!addresses) return <p className="text-sm text-muted-foreground">در حال بارگذاری...</p>;
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-light">آدرس‌های ذخیره‌شده</h2>
        {!showForm&&<button onClick={()=>setShowForm(true)} className="text-sm flex items-center gap-2 text-gold hover:underline"><Plus className="w-4 h-4"/>افزودن</button>}
      </div>
      {showForm&&(
        <div className="border border-gold/30 bg-gold-soft/10 p-5 space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <FF label="عنوان (خانه، محل کار)" value={form.title} onChange={v=>setForm({...form,title:v})}/>
            <FF label="شهر" value={form.city} onChange={v=>setForm({...form,city:v})}/>
          </div>
          <FF label="آدرس کامل" value={form.detail} onChange={v=>setForm({...form,detail:v})} textarea/>
          <FF label="کد پستی (۱۰ رقم)" value={form.postal_code} onChange={v=>setForm({...form,postal_code:v})}/>
          <div className="flex gap-2">
            <button onClick={add} className="bg-foreground text-ivory px-5 py-2 text-sm hover:bg-gold-deep">ذخیره</button>
            <button onClick={()=>setShowForm(false)} className="border border-border px-5 py-2 text-sm hover:border-gold">لغو</button>
          </div>
        </div>
      )}
      {!addresses.length&&!showForm&&<p className="text-center py-12 text-sm text-muted-foreground">هنوز آدرسی ندارید.</p>}
      <div className="grid sm:grid-cols-2 gap-4">
        {addresses.map(a=>(
          <div key={a.id} className={`border p-4 ${a.is_default?"border-gold":"border-border"}`}>
            <div className="flex justify-between mb-2">
              <span className="font-medium text-sm">{a.title}</span>
              {a.is_default&&<span className="text-[10px] text-gold border border-gold px-2 py-0.5">پیش‌فرض</span>}
            </div>
            <div className="text-sm text-muted-foreground space-y-1">
              <div>{a.city}</div><div>{a.detail}</div><div>کد پستی: {a.postal_code}</div>
            </div>
            <div className="flex mt-3 pt-3 border-t border-border">
              <button onClick={()=>remove(a.id)} className="text-destructive hover:underline flex items-center gap-1 text-xs ml-auto">
                <Trash2 className="w-3 h-3"/>حذف
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function FF({label,value,onChange,type="text",textarea=false}:{label:string;value:string;onChange:(v:string)=>void;type?:string;textarea?:boolean}){
  const cls="w-full bg-transparent border border-border px-4 py-3 text-sm focus:outline-none focus:border-gold transition-colors";
  return(
    <label className="block">
      <span className="text-xs text-muted-foreground mb-2 block">{label}</span>
      {textarea?<textarea rows={3} value={value} onChange={e=>onChange(e.target.value)} className={cls}/>
      :<input type={type} value={value} onChange={e=>onChange(e.target.value)} className={cls}/>}
    </label>
  );
}
