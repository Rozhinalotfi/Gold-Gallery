export function Logo({ className = "h-12 w-auto" }: { className?: string }) {
  return (
    <span
      className={`inline-flex flex-col leading-none ${className}`}
      aria-label="گالری طلا — Gold Gallery"
    >
      <span className="font-serif text-2xl md:text-3xl tracking-[0.2em] text-gold">
        GOLD GALLERY
      </span>
      <span className="text-[0.6rem] md:text-xs tracking-[0.35em] text-foreground/70">
        گالری طلا
      </span>
    </span>
  );
}
