"""Create or promote an admin-panel user.

There is no public admin registration, so admins are provisioned from the
command line:

    python manage.py create_admin 09120000000 --password "secret" --role superadmin

If the phone already exists the user is promoted (role/staff updated, and the
password reset only when --password is given).
"""
import getpass

from django.core.management.base import BaseCommand, CommandError

from accounts.models import User


class Command(BaseCommand):
    help = "Create or promote an admin-panel user (phone + password)."

    def add_arguments(self, parser):
        parser.add_argument("phone", help="Login phone, e.g. 09120000000")
        parser.add_argument("--password", help="Password (prompted if omitted)")
        parser.add_argument("--first-name", default="مدیر")
        parser.add_argument("--last-name", default="سیستم")
        parser.add_argument(
            "--role", choices=["admin", "superadmin"], default="admin",
            help="admin or superadmin (default: admin)",
        )

    def handle(self, *args, **opts):
        phone = opts["phone"].strip()
        password = opts.get("password") or getpass.getpass("Password: ")
        if not password:
            raise CommandError("رمز عبور الزامی است")

        user, created = User.objects.get_or_create(
            phone=phone,
            defaults={"first_name": opts["first_name"], "last_name": opts["last_name"]},
        )
        user.role        = opts["role"]
        user.is_staff     = True
        user.is_superuser = opts["role"] == "superadmin"
        user.is_verified  = True
        user.is_active    = True
        if opts.get("password"):
            user.set_password(password)
        elif created:
            user.set_password(password)
        user.save()

        verb = "created" if created else "promoted"
        self.stdout.write(self.style.SUCCESS(
            f"Admin {verb}: {phone} (role={opts['role']})",
        ))
