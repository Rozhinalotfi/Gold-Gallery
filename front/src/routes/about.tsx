import { createFileRoute, Link } from "@tanstack/react-router";
import craftsmanship from "@/assets/craftsmanship.jpg";
import { Reveal } from "@/components/Reveal";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "داستان برند | گالری طلا" },
      {
        name: "description",
        content: "داستان گالری طلا — گالری طلای دست‌ساز ایرانی با وسواس روی هر قطعه.",
      },
      { property: "og:title", content: "داستان برند | گالری طلا" },
      { property: "og:description", content: "گالری طلای دست‌ساز ایرانی، وسواس روی هر قطعه." },
      { property: "og:image", content: craftsmanship },
    ],
    links: [{ rel: "canonical", href: "/about" }],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <div className="pt-32">
      <section className="px-6 md:px-10 max-w-4xl mx-auto text-center mb-20">
        <div className="font-serif-en text-[11px] text-gold mb-4">OUR STORY</div>
        <h1 className="text-4xl md:text-6xl font-light leading-[1.3]">
          گالری طلا،
          <br />
          <span className="text-gold-gradient">روایت طلایی ظرافت</span>
        </h1>
        <div className="hairline w-24 mx-auto mt-8" />
      </section>

      <Reveal>
        <div className="aspect-[21/9] overflow-hidden mb-20 img-zoom mx-[50px] md:mx-[120px] lg:mx-[200px]">
          <img
            src={craftsmanship}
            alt="کارگاه ساخت طلا"
            width={1600}
            height={1100}
            className="w-full h-full object-cover"
          />
        </div>
      </Reveal>

      <section className="px-6 md:px-10 max-w-3xl mx-auto space-y-10 text-base leading-loose text-muted-foreground">
        <Reveal>
          <p>
            گالری طلا از یک باور ساده زاده شد: طلا فقط یک فلز نیست — یک روایت است؛ روایتی
            که از دست‌های استادکار به قلب آدم‌ها می‌رسد. ما در دل تهران، گالری‌ای ساختیم که در آن
            هر قطعه طلا، با همان وسواسی ساخته می‌شود که یک نقاش روی بوم خود می‌گذارد.
          </p>
        </Reveal>
        <Reveal>
          <p>
           محصولاتی ما همیشه محدودند. ما به جای تولید انبوه، روی هر قطعه زمان می‌گذاریم. طراحی،
            ریخته‌گری، تراش نگین، جلا — همه در کارگاه خودمان انجام می‌شود. این یعنی هر طلایی که
            از گالری طلا می‌خرید، یک اثر دست‌ساز است، نه یک محصول کارخانه‌ای.
          </p>
        </Reveal>
        <Reveal>
          <p className="text-foreground text-lg">
            «طلا، صبور است. ما هم همین‌طور می‌سازیم.»
          </p>
        </Reveal>

        {/* <Reveal>
          <div className="grid grid-cols-3 gap-6 pt-12 border-t border-border">
            {[
              { num: "۱۲", label: "سال تجربه" },
              { num: "۸+", label: "استادکار" },
              { num: "۱۰۰٪", label: "طلای اصل" },
            ].map((s) => (
              <div key={s.label} className="text-center">
                <div className="text-3xl md:text-4xl text-gold font-light">{s.num}</div>
                <div className="text-xs text-muted-foreground mt-2">{s.label}</div>
              </div>
            ))}
          </div>
        </Reveal> */}

        <Reveal>
          <div className="text-center pt-12">
            <Link
              to="/collections"
              className="inline-block bg-foreground text-ivory px-8 py-3.5 text-sm hover:bg-gold-deep transition-colors"
            >
              مشاهده محصولات
            </Link>
          </div>
        </Reveal>
      </section>

      <div className="h-20" />
    </div>
  );
}
