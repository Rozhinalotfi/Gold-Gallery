import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Lock } from "lucide-react";
import { adminAPI, adminTokens } from "@/api/admin";
import { Logo } from "@/components/Logo";
import { normalizeIrPhone } from "@/lib/phone";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/login")({
  ssr: false,
  head: () => ({
    meta: [{ title: "ورود مدیریت | گالری طلا" }, { name: "robots", content: "noindex" }],
  }),
  component: AdminLoginPage,
});

function AdminLoginPage() {
  const navigate = useNavigate();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  // Already signed in → skip straight to the dashboard.
  useEffect(() => {
    if (adminTokens.access) navigate({ to: "/admin", replace: true });
  }, [navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeIrPhone(phone);
    if (!normalized) return toast.error("شماره موبایل معتبر نیست");
    if (!password) return toast.error("رمز عبور را وارد کنید");
    setBusy(true);
    try {
      const res = await adminAPI.login(normalized, password);
      adminTokens.save(res.data.access, res.data.refresh);
      toast.success("خوش آمدید");
      navigate({ to: "/admin", replace: true });
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "ورود ناموفق بود");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <Logo />
          <div className="font-serif-en text-[11px] text-gold mt-4">ADMIN PANEL</div>
          <h1 className="text-2xl font-light mt-1">پنل مدیریت</h1>
        </div>

        <form onSubmit={submit} className="lux-card p-8 space-y-5">
          <label className="block">
            <span className="text-xs text-muted-foreground mb-2 block">شماره موبایل</span>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              dir="ltr"
              autoComplete="username"
              placeholder="09xxxxxxxxx"
              className="w-full bg-transparent border border-border px-4 py-3 text-sm text-left focus:outline-none focus:border-gold transition-colors"
            />
          </label>
          <label className="block">
            <span className="text-xs text-muted-foreground mb-2 block">رمز عبور</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              className="w-full bg-transparent border border-border px-4 py-3 text-sm focus:outline-none focus:border-gold transition-colors"
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="w-full flex items-center justify-center gap-2 bg-foreground text-ivory py-3.5 text-sm hover:bg-gold-deep transition-colors duration-500 disabled:opacity-50"
          >
            <Lock className="w-4 h-4" />
            {busy ? "در حال ورود..." : "ورود به پنل"}
          </button>
        </form>
        <p className="text-center text-xs text-muted-foreground mt-6">
          دسترسی فقط برای مدیران مجاز است.
        </p>
      </div>
    </div>
  );
}
