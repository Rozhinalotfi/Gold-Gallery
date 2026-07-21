import { Link } from "@tanstack/react-router";
import { Instagram, Send, Phone } from "lucide-react";
import { Logo } from "@/components/Logo";

export function Footer() {
  return (
    <footer className="bg-foreground text-ivory mt-8 md:mt-24">
      <div className="max-w-7xl mx-auto px-6 md:px-10 py-5 md:py-16 grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-4 md:gap-10">
        <div className="col-span-2">
          <div className="flex items-center gap-3 md:block">
            <Logo className="h-12 w-auto shrink-0 md:h-20" />
            <p className="text-[12px] sm:text-sm text-ivory/60 leading-snug md:leading-loose md:mt-5 md:max-w-md">
              گالری طلا، روایتی آرام از زیبایی پایدار است؛ قطعاتی برای لحظه‌های مهم
              زندگی.
            </p>
          </div>
        </div>

        <div>
          <h4 className="text-[11px] sm:text-xs font-serif-en text-gold mb-2 md:mb-4">MENU</h4>
          <ul className="space-y-1.5 md:space-y-3 text-[12px] sm:text-sm text-ivory/70">
            <li><Link to="/collections" className="hover:text-gold">محصولات</Link></li>
            <li><Link to="/about" className="hover:text-gold">داستان برند</Link></li>
            <li><Link to="/policies" className="hover:text-gold">قوانین و حریم خصوصی</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-[11px] sm:text-xs font-serif-en text-gold mb-2 md:mb-4">FOLLOW</h4>
          <div className="flex gap-2.5 md:gap-4">
            <span aria-label="Instagram" className="w-8 h-8 md:w-10 md:h-10 rounded-full border border-ivory/20 flex items-center justify-center hover:border-gold hover:text-gold transition-colors">
              <Instagram className="w-4 h-4" />
            </span>
            <span aria-label="Telegram" className="w-8 h-8 md:w-10 md:h-10 rounded-full border border-ivory/20 flex items-center justify-center hover:border-gold hover:text-gold transition-colors">
              <Send className="w-4 h-4" />
            </span>
            <span aria-label="تماس تلفنی" className="w-8 h-8 md:w-10 md:h-10 rounded-full border border-ivory/20 flex items-center justify-center hover:border-gold hover:text-gold transition-colors">
              <Phone className="w-4 h-4" />
            </span>
          </div>
          <p className="mt-3 md:mt-6 text-[10px] sm:text-xs text-ivory/40 leading-snug md:leading-relaxed">
            گرگان
            <br />
          </p>
        </div>
      </div>

      <div className="border-t border-ivory/10">
        <div className="max-w-7xl mx-auto px-6 md:px-10 py-3 md:py-6 flex flex-col md:flex-row items-center justify-between gap-2 md:gap-3 text-[10px] sm:text-xs text-ivory/40">
          <span>© ۱۴۰۴ گالری طلا — تمامی حقوق محفوظ است.</span>
        </div>
      </div>
    </footer>
  );
}
