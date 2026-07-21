import { createFileRoute, Link, useSearch } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Check, X, Loader2 } from "lucide-react";
import { toFa } from "@/lib/format";
import { paymentAPI } from "@/api/services";

export const Route = createFileRoute("/checkout/callback")({
  ssr: false,
  validateSearch: (search: Record<string, unknown>) => ({
    Authority: (search.Authority as string) || (search.authority as string) || "",
    Status:    (search.Status    as string) || (search.status    as string) || "",
  }),
  head: () => ({ meta: [{ title: "نتیجه پرداخت | گالری طلا" }] }),
  component: CallbackPage,
});

type State =
  | { kind: "loading" }
  | { kind: "paid";      refId?: string }
  | { kind: "cancelled" }
  | { kind: "failed";    message?: string };

function CallbackPage() {
  const { Authority, Status } = useSearch({ from: "/checkout/callback" });
  const [state, setState] = useState<State>({ kind: "loading" });

  useEffect(() => {
    if (!Authority) { setState({ kind: "failed", message: "اطلاعات پرداخت ناقص است" }); return; }
    paymentAPI.verify(Authority, Status)
      .then(res => {
        if (res.data.ref_id) setState({ kind: "paid", refId: res.data.ref_id });
        else if (Status === "NOK") setState({ kind: "cancelled" });
        else setState({ kind: "failed", message: res.data.detail });
      })
      .catch(() => setState({ kind: "failed", message: "خطا در اتصال به سرور" }));
  }, [Authority, Status]);

  return (
    <div className="pt-40 pb-24 px-6 max-w-2xl mx-auto text-center">
      {state.kind === "loading" && (
        <><Loader2 className="w-12 h-12 mx-auto text-gold animate-spin mb-6"/><h1 className="text-2xl font-light">در حال تایید پرداخت...</h1></>
      )}
      {state.kind === "paid" && (
        <>
          <div className="w-20 h-20 rounded-full bg-gold-soft/40 mx-auto flex items-center justify-center mb-8">
            <Check className="w-9 h-9 text-gold" strokeWidth={1.4}/>
          </div>
          <div className="font-serif-en text-[11px] text-gold mb-3">PAYMENT SUCCESSFUL</div>
          <h1 className="text-3xl font-light mb-5">پرداخت موفق</h1>
          <p className="text-sm text-muted-foreground mb-8">سفارش شما با موفقیت ثبت شد.</p>
          {state.refId && (
            <div className="lux-card inline-block px-8 py-6 mb-8">
              <div className="text-xs text-muted-foreground mb-2">شماره تراکنش زرین‌پال</div>
              <div className="font-serif-en text-2xl text-gold tracking-wider" dir="ltr">{toFa(state.refId)}</div>
            </div>
          )}
          <div className="flex gap-3 justify-center flex-wrap">
            <Link to="/account" className="bg-foreground text-ivory px-8 py-3.5 text-sm hover:bg-gold-deep">مشاهده سفارش‌ها</Link>
            <Link to="/collections" className="border border-foreground px-8 py-3.5 text-sm hover:border-gold hover:text-gold">ادامه خرید</Link>
          </div>
        </>
      )}
      {state.kind === "cancelled" && (
        <>
          <div className="w-20 h-20 rounded-full bg-muted mx-auto flex items-center justify-center mb-8">
            <X className="w-9 h-9 text-muted-foreground" strokeWidth={1.4}/>
          </div>
          <h1 className="text-2xl font-light mb-3">پرداخت لغو شد</h1>
          <p className="text-sm text-muted-foreground mb-8">هیچ مبلغی کسر نشده است.</p>
          <Link to="/checkout" className="bg-foreground text-ivory px-8 py-3.5 text-sm hover:bg-gold-deep">تلاش مجدد</Link>
        </>
      )}
      {state.kind === "failed" && (
        <>
          <div className="w-20 h-20 rounded-full bg-destructive/15 mx-auto flex items-center justify-center mb-8">
            <X className="w-9 h-9 text-destructive" strokeWidth={1.4}/>
          </div>
          <h1 className="text-2xl font-light mb-3">پرداخت ناموفق</h1>
          <p className="text-sm text-muted-foreground mb-8">{state.message}</p>
          <Link to="/checkout" className="bg-foreground text-ivory px-8 py-3.5 text-sm hover:bg-gold-deep">تلاش مجدد</Link>
        </>
      )}
    </div>
  );
}
