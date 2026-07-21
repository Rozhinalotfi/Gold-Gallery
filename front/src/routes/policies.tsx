import { createFileRoute } from "@tanstack/react-router";
import { Truck, RotateCcw, Repeat, ShieldCheck } from "lucide-react";
import { Reveal } from "@/components/Reveal";

export const Route = createFileRoute("/policies")({
  head: () => ({
    meta: [
      { title: "ارسال، بازگشت و تعویض کالا | گالری طلا" },
      {
        name: "description",
        content:
          "راهنمای ارسال، شرایط مرجوعی و قوانین تعویض محصولات گالری طلا — اطلاعات کامل پیش از خرید.",
      },
      { property: "og:title", content: "ارسال، بازگشت و تعویض کالا | گالری طلا" },
      {
        property: "og:description",
        content: "همه‌چیز درباره ارسال، مرجوعی و تعویض محصولات پیش از خرید.",
      },
    ],
    links: [{ rel: "canonical", href: "/policies" }],
  }),
  component: PoliciesPage,
});

const sections = [
  {
    id: "shipping",
    icon: Truck,
    en: "SHIPPING",
    title: "ارسال و تحویل",
    items: [
      "تمام سفارش‌ها پس از تأیید پرداخت، طی ۱ تا ۳ روز کاری آماده‌سازی و ارسال می‌شوند.",
      "ارسال محصولات از طریق پست پیشتاز و برای سفارش‌های ارزش‌بالا با پیک ویژه و بیمه انجام می‌شود.",
      "هزینه و زمان ارسال بسته به شهر مقصد متفاوت است و پیش از نهایی‌شدن سفارش به شما نمایش داده می‌شود.",
      "کد رهگیری مرسوله پس از تحویل به پست، از طریق پیامک برای شما ارسال می‌گردد.",
      "تمامی مرسوله‌ها در بسته‌بندی ایمن و بیمه‌شده تحویل داده می‌شوند.",
    ],
  },
  {
    id: "returns",
    icon: RotateCcw,
    en: "RETURNS",
    title: "بازگشت و مرجوعی",
    items: [
      "تا ۷ روز پس از دریافت کالا، در صورت رضایت‌نداشتن می‌توانید درخواست مرجوعی ثبت کنید.",
      "کالا باید بدون استفاده، همراه با بسته‌بندی، شناسنامه و فاکتور اصلی بازگردانده شود.",
      "محصولات سفارشی‌سازی‌شده یا حکّاکی‌شده مطابق درخواست مشتری قابل مرجوع‌کردن نیستند.",
      "پس از بررسی و تأیید سلامت کالا، مبلغ حداکثر طی ۷ روز کاری به حساب شما بازگردانده می‌شود.",
      "هزینه بازگرداندن کالای سالم بر عهده خریدار است؛ در صورت ایراد یا اشتباه ارسال، بر عهده ماست.",
    ],
  },
  {
    id: "exchanges",
    icon: Repeat,
    en: "EXCHANGES",
    title: "تعویض محصول",
    items: [
      "امکان تعویض سایز انگشتر و دستبند تا ۷ روز پس از خرید فراهم است.",
      "در صورت تمایل به تعویض با محصولی دیگر، مابه‌التفاوت قیمت بر اساس نرخ روز طلا محاسبه می‌شود.",
      "کالای تعویضی باید بدون آسیب، خط‌وخش و استفاده، همراه با بسته‌بندی اولیه باشد.",
      "برای ثبت درخواست تعویض کافی است از طریق راه‌های ارتباطی با پشتیبانی در تماس باشید.",
    ],
  },
  {
    id: "protection",
    icon: ShieldCheck,
    en: "BUYER PROTECTION",
    title: "حمایت از خریدار و حقوق شما",
    items: [
      "اصالت و عیار تمامی محصولات تضمین‌شده و دارای فاکتور رسمی است.",
      "اطلاعات شخصی و پرداختی شما محرمانه نگه داشته می‌شود و در اختیار شخص ثالث قرار نمی‌گیرد.",
      "قیمت‌گذاری شفاف بوده و اجرت، سود و مالیات پیش از پرداخت به‌صورت کامل نمایش داده می‌شود.",
      "این صفحه صرفاً جنبه اطلاع‌رسانی دارد و برای آگاهی شما پیش از خرید تنظیم شده است.",
    ],
  },
];

function PoliciesPage() {
  return (
    <div className="pt-32">
      <section className="px-6 md:px-10 max-w-4xl mx-auto text-center mb-16">
        <div className="font-serif-en text-[11px] text-gold mb-4">SHIPPING · RETURNS · EXCHANGES</div>
        <h1 className="text-3xl md:text-5xl font-light leading-[1.3]">
          ارسال، بازگشت و
          <br />
          <span className="text-gold-gradient">تعویض کالا</span>
        </h1>
        <p className="text-sm md:text-base text-muted-foreground mt-6 max-w-2xl mx-auto leading-loose">
          هر آنچه پیش از خرید لازم است درباره روند ارسال، شرایط مرجوعی و قوانین تعویض محصولات
          بدانید، در این صفحه گردآوری شده است.
        </p>
        <div className="hairline w-24 mx-auto mt-8" />
      </section>

      <section className="px-6 md:px-10 max-w-3xl mx-auto space-y-12 pb-12">
        {sections.map((s) => (
          <Reveal key={s.id}>
            <section id={s.id} className="scroll-mt-28 lux-card bg-sand/30 border border-border p-6 md:p-10">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-11 h-11 rounded-full bg-foreground text-ivory flex items-center justify-center shrink-0">
                  <s.icon className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-serif-en text-[10px] text-gold mb-1">{s.en}</div>
                  <h2 className="text-xl md:text-2xl font-light">{s.title}</h2>
                </div>
              </div>
              <ul className="space-y-4 text-sm md:text-base text-muted-foreground leading-loose">
                {s.items.map((item, idx) => (
                  <li key={idx} className="flex gap-3">
                    <span className="mt-2.5 w-1.5 h-1.5 rounded-full bg-gold shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          </Reveal>
        ))}
      </section>

      <div className="h-20" />
    </div>
  );
}
