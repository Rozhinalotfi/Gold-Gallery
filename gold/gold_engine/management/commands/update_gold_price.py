from django.core.management.base import BaseCommand

from gold_engine.services import GoldPriceError, run_price_update


class Command(BaseCommand):
    help = "Fetch the latest 18k gold price (price18) and recalculate all product prices."

    def add_arguments(self, parser):
        parser.add_argument(
            "--no-fallback",
            action="store_true",
            help="Fail instead of using the last known-good price when the API is unavailable.",
        )

    def handle(self, *args, **options):
        try:
            result = run_price_update(allow_fallback=not options["no_fallback"])
        except GoldPriceError as exc:
            self.stderr.write(self.style.ERROR(f"بروزرسانی قیمت ناموفق بود: {exc}"))
            return

        self.stdout.write(
            self.style.SUCCESS(
                f"قیمت طلا ({result['source']}) = {result['price18']:,} — "
                f"{result['products_updated']} محصول آپدیت شد"
            )
        )
