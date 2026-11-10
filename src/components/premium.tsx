import type { CSSProperties, ComponentType, ReactNode } from "react";

/**
 * Shared storefront building blocks: the light grid-and-glow page header,
 * section headings with an eyebrow, and icon tiles. Motion comes from the
 * CSS in globals.css (animate-*, data-reveal), which is skipped for visitors
 * who ask for reduced motion.
 */

type Icon = ComponentType<{ className?: string }>;

/** Staggers sibling scroll reveals: the nth card starts a little after the one before. */
export function stagger(index: number): CSSProperties {
  return { "--i": index } as CSSProperties;
}

/** Delays a page-load entrance (animate-rise / animate-float / animate-drift). */
export function delay(ms: number): CSSProperties {
  return { "--delay": `${ms}ms` } as CSSProperties;
}

/** Soft brand glows that drift behind a section. */
export function GlowBackdrop({ grid = true, dark = false }: { grid?: boolean; dark?: boolean }) {
  return (
    <>
      {grid && <div className={`${dark ? "bg-grid-light" : "bg-grid"} pointer-events-none absolute inset-0`} aria-hidden="true" />}
      <div
        className={`animate-drift pointer-events-none absolute -top-24 start-[-6rem] h-80 w-80 rounded-full blur-3xl ${
          dark ? "bg-brand/25" : "bg-brand/15"
        }`}
        aria-hidden="true"
      />
      <div
        className={`animate-drift pointer-events-none absolute -bottom-32 end-[-4rem] h-96 w-96 rounded-full blur-3xl ${
          dark ? "bg-orange-500/15" : "bg-orange-300/20"
        }`}
        style={delay(4000)}
        aria-hidden="true"
      />
    </>
  );
}

/**
 * The page header used across the storefront: eyebrow chip, a title with an
 * optional gradient accent, a subtitle, optional actions and an optional
 * picture on the side.
 */
export function PageHero({
  eyebrow,
  icon: EyebrowIcon,
  title,
  accent,
  subtitle,
  children,
  aside,
  compact = false,
}: {
  eyebrow?: string;
  icon?: Icon;
  title: ReactNode;
  accent?: string;
  subtitle?: ReactNode;
  children?: ReactNode;
  aside?: ReactNode;
  compact?: boolean;
}) {
  return (
    <section className="relative overflow-hidden border-b border-line bg-surface">
      <GlowBackdrop />
      <div
        className={`container-page relative ${
          aside ? "grid grid-cols-1 items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]" : ""
        } ${compact ? "py-10 sm:py-12" : "py-12 sm:py-16"}`}
      >
        <div>
          {eyebrow && (
            <p className="animate-rise inline-flex items-center gap-2 rounded-full border border-line bg-white/80 px-3 py-1 text-xs font-medium text-muted backdrop-blur">
              {EyebrowIcon && <EyebrowIcon className="h-3.5 w-3.5 text-brand" />}
              {eyebrow}
            </p>
          )}
          <h1
            className={`animate-rise max-w-3xl font-bold leading-[1.1] tracking-tight text-ink ${eyebrow ? "mt-4" : ""} ${
              compact ? "text-3xl sm:text-4xl" : "text-3xl sm:text-4xl lg:text-5xl"
            }`}
            style={delay(100)}
          >
            {title}
            {accent && (
              <>
                {" "}
                <span className="text-gradient-brand">{accent}</span>
              </>
            )}
          </h1>
          {subtitle && (
            <p className="animate-rise mt-4 max-w-2xl text-sm leading-relaxed text-muted sm:text-base" style={delay(200)}>
              {subtitle}
            </p>
          )}
          {children && (
            <div className="animate-rise mt-6" style={delay(300)}>
              {children}
            </div>
          )}
        </div>
        {aside && (
          <div className="animate-rise" style={delay(200)}>
            {aside}
          </div>
        )}
      </div>
    </section>
  );
}

/** Eyebrow, title and subtitle for a section, with an optional link on the far side. */
export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  action,
  light = false,
  id,
}: {
  eyebrow?: string;
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  light?: boolean;
  id?: string;
}) {
  return (
    <div data-reveal className="flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        {eyebrow && <p className={`eyebrow ${light ? "text-white/60" : ""}`}>{eyebrow}</p>}
        <h2
          id={id}
          className={`text-2xl font-bold tracking-tight sm:text-3xl ${eyebrow ? "mt-2" : ""} ${light ? "text-white" : "text-ink"}`}
        >
          {title}
        </h2>
        {subtitle && (
          <p className={`mt-2 text-sm leading-relaxed sm:text-base ${light ? "text-white/70" : "text-muted"}`}>{subtitle}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/**
 * A rounded icon square. Inside an element with `group`, it fills with the
 * brand colour on hover.
 */
export function IconTile({ icon: TileIcon, size = "md", className = "" }: { icon: Icon; size?: "sm" | "md" | "lg"; className?: string }) {
  const box = size === "sm" ? "h-9 w-9 rounded-lg" : size === "lg" ? "h-14 w-14 rounded-2xl" : "h-11 w-11 rounded-xl";
  const glyph = size === "sm" ? "h-4 w-4" : size === "lg" ? "h-6 w-6" : "h-5 w-5";
  return (
    <span
      className={`grid shrink-0 place-items-center bg-brand/8 text-brand transition duration-300 group-hover:scale-110 group-hover:bg-brand group-hover:text-white group-hover:shadow-lg group-hover:shadow-brand/25 ${box} ${className}`}
    >
      <TileIcon className={glyph} />
    </span>
  );
}
