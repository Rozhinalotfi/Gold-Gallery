import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";

import appCss from "../styles.css?url";
import { CartProvider } from "@/lib/cart";
import { AuthProvider } from "@/lib/auth";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CartDrawer } from "@/components/CartDrawer";
import { Toaster } from "@/components/ui/sonner";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <div className="font-serif-en text-xs text-gold">404</div>
        <h1 className="mt-3 text-3xl font-light text-foreground">صفحه‌ای یافت نشد</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          صفحه‌ای که به دنبال آن هستید موجود نیست یا منتقل شده است.
        </p>
        <div className="mt-8">
          <Link
            to="/"
            className="inline-flex items-center justify-center bg-foreground px-6 py-3 text-sm text-ivory hover:bg-gold-deep transition-colors"
          >
            بازگشت به خانه
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-2xl font-light text-foreground">این صفحه بارگذاری نشد</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          مشکلی پیش آمده است. لطفاً دوباره تلاش کنید.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="bg-foreground px-5 py-2.5 text-sm text-ivory hover:bg-gold-deep transition-colors"
          >
            تلاش دوباره
          </button>
          <a href="/" className="border border-border px-5 py-2.5 text-sm hover:border-gold hover:text-gold transition-colors">
            بازگشت به خانه
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "گالری طلا | گالری طلای لوکس" },
      {
        name: "description",
        content:
          "گالری طلا — گالری طلای دست‌ساز با کالکشن انگشتر، گردنبند، دستبند و گوشواره با عیار ۱۸. طلا، روایت جاودانگی زیبایی.",
      },
      { name: "author", content: "Gold Gallery" },
      { property: "og:site_name", content: "Gold Gallery" },
      { property: "og:title", content: "گالری طلا | گالری طلای لوکس" },
      { property: "og:type", content: "website" },
      {
        property: "og:description",
        content: "گالری طلای دست‌ساز با کالکشن انگشتر، گردنبند، دستبند و گوشواره.",
      },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  // The admin panel renders its own full-page chrome (sidebar/topbar), so the
  // storefront header/footer/cart are suppressed under /admin.
  const isAdmin = useRouterState({
    select: (s) => s.location.pathname.startsWith("/admin"),
  });

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <CartProvider>
          {isAdmin ? (
            <Outlet />
          ) : (
            <>
              <Header />
              <main className="min-h-screen">
                <Outlet />
              </main>
              <Footer />
              <CartDrawer />
            </>
          )}
          <Toaster position="top-center" dir="rtl" richColors closeButton />
        </CartProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
