from decimal import Decimal
from io import BytesIO

from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from PIL import Image

from products.models import Category, Product, ProductSizeInventory, SIZE_REQUIRED_SLUGS


def placeholder_image(name: str) -> ContentFile:
    img = Image.new("RGB", (800, 1000), color=(235, 228, 210))
    buf = BytesIO()
    img.save(buf, format="JPEG", quality=85)
    return ContentFile(buf.getvalue(), name=f"{name}.jpg")


SEED = [
    {
        "category": "rings",
        "name": "انگشتر سولیتر آرورا",
        "description": "انگشتر سولیتر آرورا با طراحی مینیمال و خطوط نرم، نگین الماس اصل را به آرامی در آغوش طلای ۱۸ عیار نگه می‌دارد.",
        "weight": "3.200",
        "final_price": 48_500_000,
        "stock": 5,
        "sizes": {"54": 2, "56": 1, "58": 0, "فری‌سایز": 2},
    },
    {
        "category": "necklaces",
        "name": "گردنبند زمرد ویسپر",
        "description": "گردنبند زمرد ویسپر، روایتی آرام از سبزی پایدار است؛ زنجیر ظریف طلایی و نگین زمرد گرد.",
        "weight": "2.600",
        "final_price": 36_900_000,
        "stock": 4,
    },
    {
        "category": "bracelets",
        "name": "دستبند لینه‌آ",
        "description": "دستبند لینه‌آ با خطوط ساده و سبک، انتخابی آرام برای روزهای کاری و شب‌های لوکس.",
        "weight": "4.800",
        "final_price": 29_800_000,
        "stock": 6,
        "sizes": {"17": 3, "18": 2, "فری‌سایز": 1},
    },
    {
        "category": "earrings",
        "name": "گوشواره پرلا",
        "description": "گوشواره پرلا، حلقه‌های ظریف طلا با مروارید درخشان؛ تعادلی میان مدرنیته و ظرافت کلاسیک.",
        "weight": "1.900",
        "final_price": 18_700_000,
        "stock": 8,
    },
    {
        "category": "rings",
        "name": "انگشتر سیگنت رویال",
        "description": "انگشتر سیگنت رویال، با حجمی گرم و سطح صیقلی، حضوری قاطع روی دست دارد.",
        "weight": "6.400",
        "final_price": 62_400_000,
        "stock": 3,
        "sizes": {"58": 1, "60": 1, "62": 1, "فری‌سایز": 0},
    },
    {
        "category": "bracelets",
        "name": "دستبند اِتوال",
        "description": "دستبند اِتوال، رشته‌ای از الماس‌های ریز که در نور به آرامی می‌درخشند.",
        "weight": "5.200",
        "final_price": 84_500_000,
        "stock": 2,
        "sizes": {"16": 1, "18": 1, "فری‌سایز": 2},
    },
    {
        "category": "coins",
        "name": "سکه تمام بهار آزادی",
        "description": "سکه تمام بهار آزادی طرح جدید، ضرب بانک مرکزی، با خلوص و وزن استاندارد.",
        "weight": "8.136",
        "final_price": 41_200_000,
        "stock": 10,
    },
    {
        "category": "coins",
        "name": "طلای آب شده ۱۸ عیار",
        "description": "شمش طلای آب شده ۱۸ عیار با کیفیت بالا، مناسب برای سرمایه‌گذاری و خرید روزانه.",
        "weight": "10.000",
        "final_price": 33_500_000,
        "stock": 20,
    },
]

CATEGORY_LABELS = {
    "rings": "انگشتر",
    "necklaces": "گردنبند",
    "bracelets": "بنگل و دستبند",
    "earrings": "گوشواره",
    "coins": "سکه و طلا آب شده",
}


class Command(BaseCommand):
    help = "Seed demo categories and products for local development"

    def handle(self, *args, **options):
        created_products = 0
        for slug, label in CATEGORY_LABELS.items():
            Category.objects.get_or_create(slug=slug, defaults={"name": label})

        for item in SEED:
            category = Category.objects.get(slug=item["category"])
            sized = item["category"] in SIZE_REQUIRED_SLUGS
            product, created = Product.objects.get_or_create(
                name=item["name"],
                defaults={
                    "category": category,
                    "description": item["description"],
                    "weight": Decimal(item["weight"]),
                    "unit": "gram",
                    "wage_percent": Decimal("12.00"),
                    "profit_margin": Decimal("8.00"),
                    "final_price": item["final_price"],
                    # Sized products track stock per size, so the flat field is 0.
                    "stock": 0 if sized else item["stock"],
                    "is_active": True,
                },
            )
            # Seed per-size inventory for rings/bracelets (idempotent).
            for size, qty in item.get("sizes", {}).items():
                ProductSizeInventory.objects.get_or_create(
                    product=product, size=size, defaults={"stock_quantity": qty},
                )
            if created:
                # Include the extension so the stored file is e.g.
                # "products/rings-1.jpg" — without it mimetypes can't detect the
                # type and browsers won't render the image (octet-stream).
                product.image.save(
                    f"{item['category']}-{product.pk}.jpg",
                    placeholder_image(item["name"]),
                    save=True,
                )
                created_products += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"Seed complete — {created_products} new products, {Product.objects.count()} total",
            ),
        )
