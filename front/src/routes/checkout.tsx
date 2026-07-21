import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { User as UserIcon } from "lucide-react";
import { useCart } from "@/lib/cart";
import { useAuth } from "@/lib/auth";
import { authAPI, orderAPI, paymentAPI, type DjangoAddress } from "@/api/services";
import { formatPrice, toFa } from "@/lib/format";
import { normalizeIrPhone } from "@/lib/phone";
import { handleProductImageError } from "@/lib/products";
import { toast } from "sonner";

export const Route = createFileRoute("/checkout")({
  ssr: false,
  head: () => ({
    meta: [{ title: "تکمیل خرید | گالری طلا" }, { name: "robots", content: "noindex" }],
  }),
  component: CheckoutPage,
});

const steps = ["اطلاعات مشتری", "آدرس و ارسال", "پرداخت"];
const isGorgan = (city: string) => ["گرگان", "gorgan"].some((g) => city.toLowerCase().includes(g));
const SHIPPING = { post: 80000, courier: 60000 };

function CheckoutPage() {
  const { detailed, subtotal, clear } = useCart();
  const { user, isLoggedIn } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [addresses, setAddresses] = useState<DjangoAddress[]>([]);
  const [selAddr, setSelAddr] = useState<number | "new">("new");
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    phone: "",
    address: "",
    city: "",
    postal: "",
    method: "post" as "post" | "courier",
  });

  // prefill از پروفایل
  useEffect(() => {
    if (!isLoggedIn) return;
    authAPI
      .profile()
      .then((r) => {
        const p = r.data;
        setForm((f) => ({ ...f, firstName: p.first_name, lastName: p.last_name, phone: p.phone }));
      })
      .catch(() => {});
    authAPI
      .getAddresses()
      .then((r) => {
        setAddresses(r.data);
        const def = r.data.find((a) => a.is_default) ?? r.data[0];
        if (def) {
          setSelAddr(def.id);
          setForm((f) => ({ ...f, address: def.detail, city: def.city, postal: def.postal_code }));
        }
      })
      .catch(() => {});
  }, [isLoggedIn]);

  useEffect(() => {
    if (!isGorgan(form.city) && form.method === "courier")
      setForm((f) => ({ ...f, method: "post" }));
  }, [form.city]);

  const shipping = SHIPPING[form.method];
  const total = subtotal + shipping;
  const u = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const pickAddr = (id: number | "new") => {
    setSelAddr(id);
    if (id === "new") {
      setForm((f) => ({ ...f, address: "", city: "", postal: "" }));
      return;
    }
    const a = addresses.find((x) => x.id === id);
    if (a) setForm((f) => ({ ...f, address: a.detail, city: a.city, postal: a.postal_code }));
  };

  const validate = (): string | null => {
    if (step === 0) {
      if (!form.firstName.trim()) return "نام الزامی است";
      if (!form.lastName.trim()) return "نام خانوادگی الزامی است";
      if (!normalizeIrPhone(form.phone)) return "شماره موبایل معتبر نیست";
    }
    if (step === 1) {
      if (!form.address.trim()) return "آدرس الزامی است";
      if (!form.city.trim()) return "شهر الزامی است";
      if (!/^\d{10}$/.test(form.postal.replace(/\D/g, ""))) return "کد پستی باید ۱۰ رقم باشد";
    }
    return null;
  };

  const placeOrder = async () => {
    if (!isLoggedIn) {
      navigate({ to: "/auth" });
      return;
    }
    setSubmitting(true);
    try {
      // اگه آدرس جدیده، ذخیره کن
      let addressId: number;
      if (selAddr === "new") {
        const res = await authAPI.addAddress({
          title: "آدرس خرید",
          province: form.city,
          city: form.city,
          detail: form.address,
          postal_code: form.postal,
          is_default: !addresses.length,
        });
        addressId = res.data.id;
      } else {
        addressId = selAddr;
      }

      // ثبت سفارش
      const orderRes = await orderAPI.create({
        address_id: addressId,
        items: detailed.map((i) => ({
          product_id: Number(i.productId),
          quantity: i.quantity,
          size: i.size,
        })),
        note: "",
      });
      const order = orderRes.data;

      // درخواست پرداخت
      const payRes = await paymentAPI.request(order.id);
      clear();
      window.location.href = payRes.data.payment_url;
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "ثبت سفارش ناموفق بود");
      setSubmitting(false);
    }
  };

  const handleNext = () => {
    const err = validate();
    if (err) {
      toast.error(err);
      return;
    }
    if (step < 2) setStep(step + 1);
    else placeOrder();
  };

  if (!detailed.length)
    return (
      <div className="pt-40 pb-24 px-6 max-w-2xl mx-auto text-center">
        <h1 className="text-3xl font-light mb-4">سبد خرید شما خالی است</h1>
        <Link
          to="/collections"
          className="inline-block bg-foreground text-ivory px-8 py-3.5 text-sm hover:bg-gold-deep mt-6"
        >
          مشاهدهمحصولات
        </Link>
      </div>
    );

  return (
    <div className="pt-32 pb-24 px-6 md:px-10 max-w-6xl mx-auto">
      <div className="text-center mb-12">
        <div className="font-serif-en text-[11px] text-gold mb-3">CHECKOUT</div>
        <h1 className="text-3xl md:text-4xl font-light">تکمیل خرید</h1>
      </div>

      {!isLoggedIn && (
        <div className="max-w-3xl mx-auto mb-8 border border-gold/40 bg-gold-soft/15 p-5 flex items-start gap-4">
          <UserIcon className="w-5 h-5 text-gold shrink-0 mt-0.5" />
          <div className="flex-1 text-sm">
            <div>برای ثبت سفارش وارد حساب شوید.</div>
          </div>
          <Link to="/auth" className="text-sm text-gold border-b border-gold">
            ورود / ثبت‌نام
          </Link>
        </div>
      )}

      {/* Steps indicator */}
      <div className="flex items-center justify-center gap-3 md:gap-6 mb-14 flex-wrap">
        {steps.map((s, i) => (
          <div key={s} className="flex items-center gap-3">
            <div
              className={`w-8 h-8 rounded-full border flex items-center justify-center text-xs ${i <= step ? "border-gold text-gold bg-gold-soft/20" : "border-border text-muted-foreground"}`}
            >
              {toFa(i + 1)}
            </div>
            <span className={`text-sm ${i === step ? "text-foreground" : "text-muted-foreground"}`}>
              {s}
            </span>
            {i < steps.length - 1 && <div className="w-8 md:w-12 h-px bg-border" />}
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-[1fr_360px] gap-10">
        <div className="lux-card p-8 md:p-10 space-y-6">
          {step === 0 && (
            <>
              <h2 className="text-xl font-light">اطلاعات مشتری</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <F label="نام *" value={form.firstName} onChange={(v) => u("firstName", v)} />
                <F
                  label="نام خانوادگی *"
                  value={form.lastName}
                  onChange={(v) => u("lastName", v)}
                />
                <F
                  label="تلفن همراه *"
                  value={form.phone}
                  onChange={(v) => u("phone", v)}
                  type="tel"
                />
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <h2 className="text-xl font-light">آدرس و ارسال</h2>
              {addresses.length > 0 && (
                <div className="space-y-2 mb-2">
                  <div className="text-sm">آدرس ذخیره‌شده</div>
                  {addresses.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => pickAddr(a.id)}
                      className={`w-full text-right px-4 py-3 border text-sm transition-colors ${selAddr === a.id ? "border-gold bg-gold-soft/15" : "border-border hover:border-foreground"}`}
                    >
                      <div className="flex justify-between">
                        <span className="font-medium">{a.title}</span>
                        {a.is_default && <span className="text-[10px] text-gold">پیش‌فرض</span>}
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">
                        {a.city} — {a.detail}
                      </div>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => pickAddr("new")}
                    className={`w-full text-right px-4 py-3 border text-sm ${selAddr === "new" ? "border-gold bg-gold-soft/15" : "border-border hover:border-foreground"}`}
                  >
                    + آدرس جدید
                  </button>
                </div>
              )}
              {(selAddr === "new" || !addresses.length) && (
                <>
                  <F
                    label="آدرس کامل *"
                    value={form.address}
                    onChange={(v) => u("address", v)}
                    textarea
                  />
                  <div className="grid sm:grid-cols-2 gap-4">
                    <F label="شهر *" value={form.city} onChange={(v) => u("city", v)} />
                    <F
                      label="کد پستی *"
                      value={form.postal}
                      onChange={(v) => u("postal", v)}
                      type="tel"
                    />
                  </div>
                </>
              )}
              <div>
                <div className="text-sm mb-3">روش ارسال</div>
                <div className="space-y-2">
                  <RadioOpt
                    label="پست پیشتاز (۳ تا ۵ روز کاری)"
                    price={formatPrice(SHIPPING.post)}
                    selected={form.method === "post"}
                    onClick={() => u("method", "post")}
                  />
                  <RadioOpt
                    label="پیک محلی (فقط گرگان)"
                    price={isGorgan(form.city) ? formatPrice(SHIPPING.courier) : "فقط گرگان"}
                    selected={form.method === "courier"}
                    disabled={!isGorgan(form.city)}
                    onClick={() => isGorgan(form.city) && u("method", "courier")}
                  />
                </div>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h2 className="text-xl font-light">بررسی و پرداخت</h2>
              <div className="text-sm space-y-1 border border-border p-4">
                <div className="font-medium mb-2">اطلاعات سفارش</div>
                <div className="text-muted-foreground">
                  گیرنده: {form.firstName} {form.lastName}
                </div>
                <div className="text-muted-foreground" dir="ltr">
                  {form.phone}
                </div>
                <div className="text-muted-foreground">
                  {form.city} — {form.address}
                </div>
                <div className="text-muted-foreground">کد پستی: {form.postal}</div>
                <div className="text-muted-foreground mt-2">
                  ارسال: {form.method === "post" ? "پست پیشتاز" : "پیک محلی"}
                </div>
              </div>
              <div className="border border-gold/40 bg-gold-soft/15 p-4 text-sm">
                پس از تایید، به درگاه امن زرین‌پال منتقل خواهید شد.
              </div>
            </>
          )}

          <div className="flex justify-between pt-6 border-t border-border">
            <Link to="/collections" className="text-sm text-muted-foreground hover:text-gold">
              ← ادامه خرید
            </Link>
            <div className="flex gap-3">
              {step > 0 && (
                <button
                  onClick={() => setStep(step - 1)}
                  className="border border-border px-6 py-2.5 text-sm hover:border-gold"
                >
                  مرحله قبل
                </button>
              )}
              <button
                onClick={handleNext}
                disabled={submitting}
                className="bg-foreground text-ivory px-7 py-2.5 text-sm hover:bg-gold-deep disabled:opacity-50"
              >
                {submitting ? "در حال انتقال..." : step === 2 ? "پرداخت با زرین‌پال" : "مرحله بعد"}
              </button>
            </div>
          </div>
        </div>

        <aside className="lux-card p-7 h-fit sticky top-28">
          <h3 className="text-sm font-serif-en text-gold mb-5">ORDER SUMMARY</h3>
          <ul className="space-y-4 mb-6">
            {detailed.map((i) => (
              <li key={`${i.productId}-${i.size ?? ""}`} className="flex gap-3 text-sm">
                <div className="w-14 h-16 bg-sand shrink-0 overflow-hidden">
                  <img
                    src={i.product.image}
                    alt=""
                    onError={handleProductImageError}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="truncate">{i.product.name}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    {toFa(i.quantity)} × {formatPrice(i.product.price)}
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <div className="border-t border-border pt-4 space-y-2 text-sm">
            <div className="flex justify-between text-muted-foreground">
              <span>جمع کالاها</span>
              <span className="text-foreground">{formatPrice(subtotal)}</span>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <span>هزینه ارسال</span>
              <span className="text-foreground">{formatPrice(shipping)}</span>
            </div>
            <div className="border-t border-border my-2" />
            <div className="flex justify-between text-base">
              <span>مبلغ قابل پرداخت</span>
              <span className="text-gold">{formatPrice(total)}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function F({
  label,
  value,
  onChange,
  type = "text",
  textarea = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  textarea?: boolean;
}) {
  const cls =
    "w-full bg-transparent border border-border px-4 py-3 text-sm focus:outline-none focus:border-gold transition-colors";
  return (
    <label className="block">
      <span className="text-xs text-muted-foreground mb-2 block">{label}</span>
      {textarea ? (
        <textarea
          rows={3}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={cls}
        />
      ) : (
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={cls}
          dir={type === "tel" ? "ltr" : undefined}
        />
      )}
    </label>
  );
}

function RadioOpt({
  label,
  price,
  selected,
  onClick,
  disabled,
}: {
  label: string;
  price: string;
  selected: boolean;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`w-full flex items-center justify-between px-5 py-4 border text-sm transition-colors ${disabled ? "border-border/50 text-muted-foreground/60 cursor-not-allowed" : selected ? "border-gold bg-gold-soft/15" : "border-border hover:border-foreground"}`}
    >
      <span className="flex items-center gap-3">
        <span
          className={`w-4 h-4 rounded-full border-2 ${selected && !disabled ? "border-gold bg-gold" : "border-border"}`}
        />
        {label}
      </span>
      <span className="text-xs text-muted-foreground">{price}</span>
    </button>
  );
}
