import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth, saveTokens } from "@/lib/auth";
import { authAPI } from "@/api/services";
import { Logo } from "@/components/Logo";
import { normalizeIrPhone, formatPhoneDisplay } from "@/lib/phone";
import { toFa } from "@/lib/format";
import { toast } from "sonner";

export const Route = createFileRoute("/auth")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "ورود و ثبت‌نام | گالری طلا" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

type Mode = "login" | "register" | "forgot";
type Step = "phone" | "otp" | "details" | "newPassword";

function AuthPage() {
  const navigate = useNavigate();
  const { isLoggedIn, refreshUser } = useAuth();
  const [mode, setMode]             = useState<Mode>("login");
  const [step, setStep]             = useState<Step>("phone");
  const [phoneInput, setPhoneInput] = useState("");
  const [phoneNorm, setPhoneNorm]   = useState("");
  const [code, setCode]             = useState("");
  const [password, setPassword]     = useState("");
  const [firstName, setFirstName]   = useState("");
  const [lastName, setLastName]     = useState("");
  const [busy, setBusy]             = useState(false);
  const [cooldown, setCooldown]     = useState(0);

  useEffect(() => {
    if (isLoggedIn) navigate({ to: "/account", replace: true });
  }, [isLoggedIn, navigate]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  const sendOtp = async () => {
    const phone = normalizeIrPhone(phoneInput);
    if (!phone) return toast.error("شماره موبایل معتبر نیست");
    setBusy(true);
    try {
      await authAPI.requestOTP(phone);
      setPhoneNorm(phone);
      setStep("otp");
      setCooldown(120);
      toast.success("کد تایید ارسال شد");
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "ارسال کد ناموفق بود");
    } finally { setBusy(false); }
  };

  const verifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(code)) return toast.error("کد تایید باید ۶ رقم باشد");
    setBusy(true);
    try {
      await authAPI.verifyOTP(phoneNorm, code);
      setStep(mode === "register" ? "details" : "newPassword");
    } catch {
      toast.error("کد نادرست یا منقضی شده است");
    } finally { setBusy(false); }
  };

  const submitLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const phone = normalizeIrPhone(phoneInput);
    if (!phone) return toast.error("شماره موبایل معتبر نیست");
    if (password.length < 8) return toast.error("رمز عبور حداقل ۸ کاراکتر");
    setBusy(true);
    try {
      const res = await authAPI.login(phone, password);
      saveTokens(res.data.access, res.data.refresh);
      await refreshUser();
      toast.success("ورود موفق");
      navigate({ to: "/" });
    } catch {
      toast.error("شماره یا رمز عبور نادرست است");
    } finally { setBusy(false); }
  };

  const submitRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim()) return toast.error("نام و نام خانوادگی الزامی است");
    if (password.length < 8) return toast.error("رمز عبور حداقل ۸ کاراکتر");
    setBusy(true);
    try {
      const res = await authAPI.register({
        phone: phoneNorm, first_name: firstName, last_name: lastName,
        password, confirm: password,
      });
      saveTokens(res.data.access, res.data.refresh);
      await refreshUser();
      toast.success("حساب شما ساخته شد");
      navigate({ to: "/" });
    } catch (err: any) {
      const data = err?.response?.data;
      toast.error(data?.detail || Object.values(data ?? {}).flat().join(" | ") || "ثبت‌نام ناموفق بود");
    } finally { setBusy(false); }
  };

  const submitReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) return toast.error("رمز عبور حداقل ۸ کاراکتر");
    setBusy(true);
    try {
      await authAPI.register({
        phone: phoneNorm, first_name: "", last_name: "",
        password, confirm: password,
      });
      const res = await authAPI.login(phoneNorm, password);
      saveTokens(res.data.access, res.data.refresh);
      await refreshUser();
      toast.success("رمز عبور تغییر کرد");
      navigate({ to: "/" });
    } catch {
      toast.error("بازیابی ناموفق بود");
    } finally { setBusy(false); }
  };

  const reset = () => { setStep("phone"); setCode(""); setPassword(""); };
  const switchMode = (m: Mode) => { setMode(m); reset(); setFirstName(""); setLastName(""); };

  return (
    <div className="min-h-screen flex items-center justify-center px-6 pt-28 pb-16 bg-gradient-to-b from-ivory to-sand">
      <div className="w-full max-w-md">
        <div className="text-center mb-10">
          <div className="font-serif-en text-[11px] text-gold mb-2">
            {mode === "login" ? "WELCOME BACK" : mode === "register" ? "JOIN US" : "RESET PASSWORD"}
          </div>
          <h1 className="text-3xl font-light">
            {mode === "login" ? "ورود به حساب" : mode === "register" ? "ساخت حساب کاربری" : "بازیابی رمز عبور"}
          </h1>
        </div>

        <div className="lux-card p-8 space-y-5" style={{ borderRadius: "1.75rem" }}>
          {/* ── LOGIN ── */}
          {mode === "login" && (
            <form onSubmit={submitLogin} className="space-y-4">
              <Input label="شماره موبایل" value={phoneInput} onChange={setPhoneInput} placeholder="09xxxxxxxxx" type="tel" />
              <Input label="رمز عبور" value={password} onChange={setPassword} type="password" />
              <SubmitBtn busy={busy}>ورود</SubmitBtn>
              <div className="flex justify-between text-xs">
                <button type="button" onClick={() => switchMode("forgot")} className="text-muted-foreground hover:text-gold">فراموشی رمز؟</button>
                <button type="button" onClick={() => switchMode("register")} className="text-gold hover:underline">ساخت حساب جدید</button>
              </div>
            </form>
          )}

          {/* ── PHONE STEP (register/forgot) ── */}
          {mode !== "login" && step === "phone" && (
            <form onSubmit={(e) => { e.preventDefault(); sendOtp(); }} className="space-y-4">
              <p className="text-xs text-muted-foreground">کد تایید به شماره شما ارسال می‌شود.</p>
              <Input label="شماره موبایل" value={phoneInput} onChange={setPhoneInput} placeholder="09xxxxxxxxx" type="tel" />
              <SubmitBtn busy={busy}>ارسال کد تایید</SubmitBtn>
              <div className="text-center text-xs">
                <button type="button" onClick={() => switchMode("login")} className="text-gold hover:underline">بازگشت به ورود</button>
              </div>
            </form>
          )}

          {/* ── OTP ── */}
          {step === "otp" && (
            <form onSubmit={verifyOtp} className="space-y-4">
              <p className="text-xs text-muted-foreground">
                کد ۶ رقمی به <span dir="ltr">{formatPhoneDisplay(phoneNorm)}</span> ارسال شد.
              </p>
              <Input label="کد تایید" value={code} onChange={(v) => setCode(v.replace(/\D/g, ""))} placeholder="______" type="tel" />
              <SubmitBtn busy={busy}>تایید کد</SubmitBtn>
              <div className="flex justify-between text-xs">
                <button type="button" onClick={() => setStep("phone")} className="text-muted-foreground hover:text-gold">ویرایش شماره</button>
                <button type="button" disabled={cooldown > 0 || busy} onClick={sendOtp}
                  className="text-gold hover:underline disabled:text-muted-foreground">
                  {cooldown > 0 ? `ارسال مجدد (${toFa(cooldown)})` : "ارسال مجدد"}
                </button>
              </div>
            </form>
          )}

          {/* ── REGISTER DETAILS ── */}
          {step === "details" && (
            <form onSubmit={submitRegister} className="space-y-4">
              <p className="text-xs text-gold">شماره تایید شد. اطلاعات خود را وارد کنید.</p>
              <div className="grid grid-cols-2 gap-3">
                <Input label="نام" value={firstName} onChange={setFirstName} />
                <Input label="نام خانوادگی" value={lastName} onChange={setLastName} />
              </div>
              <Input label="رمز عبور (حداقل ۸ کاراکتر)" value={password} onChange={setPassword} type="password" />
              <SubmitBtn busy={busy}>ساخت حساب</SubmitBtn>
            </form>
          )}

          {/* ── NEW PASSWORD ── */}
          {step === "newPassword" && (
            <form onSubmit={submitReset} className="space-y-4">
              <p className="text-xs text-gold">شماره تایید شد. رمز جدید را وارد کنید.</p>
              <Input label="رمز عبور جدید" value={password} onChange={setPassword} type="password" />
              <SubmitBtn busy={busy}>ذخیره رمز جدید</SubmitBtn>
            </form>
          )}
        </div>

        <div className="text-center mt-6">
          <Link to="/" className="text-xs text-muted-foreground hover:text-gold">← بازگشت به فروشگاه</Link>
        </div>
      </div>
    </div>
  );
}

function Input({ label, value, onChange, type = "text", placeholder }: {
  label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="text-xs text-muted-foreground mb-2 block">{label}</span>
      <input type={type} value={value} placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        dir={type === "tel" || type === "password" ? "ltr" : undefined}
        className="w-full bg-transparent border border-border rounded-full px-5 py-3 text-sm focus:outline-none focus:border-gold transition-colors" />
    </label>
  );
}

function SubmitBtn({ busy, children }: { busy: boolean; children: React.ReactNode }) {
  return (
    <button type="submit" disabled={busy}
      className="w-full rounded-full bg-foreground text-ivory py-3.5 text-sm hover:bg-gold-deep transition-colors disabled:opacity-50">
      {busy ? "در حال پردازش..." : children}
    </button>
  );
}
