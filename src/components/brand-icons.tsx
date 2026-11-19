import React from "react";

export function AppleLogo({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 170 170" fill="currentColor" className={className} aria-hidden="true">
      <path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.35.13-9.16-1.9-14.42-6.08-3.7-3.04-7.69-7.85-11.97-14.42-6.53-10.12-11.53-21.65-15-34.58-3.48-12.94-5.22-24.96-5.22-36.08 0-14.15 3.42-26.06 10.27-35.73 6.85-9.67 15.5-14.6 25.96-14.79 5.22 0 10.74 1.25 16.56 3.75 5.82 2.5 9.77 3.8 11.85 3.9 1.74 0 5.82-1.36 12.24-4.08 6.42-2.72 12.08-3.97 16.98-3.75 12.83.65 23.01 5.49 30.54 14.52-11.2 6.85-16.7 16.32-16.5 28.4.22 9.57 3.92 17.51 11.1 23.82 7.18 6.31 15.66 9.84 25.45 10.59-2.4 7.62-5.44 15.56-9.14 23.83zm-30.82-106.6c0 6.64-2.4 12.78-7.2 18.42-5.87 6.74-13.05 10.72-21.54 11.93-.22-.98-.33-1.9-.33-2.77 0-6.63 2.5-12.94 7.5-18.93 2.5-3.05 5.55-5.6 9.14-7.66 3.59-2.07 7.29-3.21 11.1-3.43.22.82.33 1.63.33 2.44z" />
    </svg>
  );
}

export function SamsungLogo({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M21.5 10.3c-.3-1.5-1.5-2.6-3.2-3.1-2.2-.6-4.6-.9-6.3-.9-1.7 0-4.1.3-6.3.9-1.7.5-2.9 1.6-3.2 3.1-.4 1.7-.4 3.7 0 5.4.3 1.5 1.5 2.6 3.2 3.1 2.2.6 4.6.9 6.3.9 1.7 0 4.1-.3 6.3-.9 1.7-.5 2.9-1.6 3.2-3.1.4-1.7.4-3.7 0-5.4zm-14.8 3.5c-.3 0-.6-.1-.8-.3-.2-.2-.3-.5-.3-.9 0-.4.1-.7.4-.9.2-.2.6-.3 1.1-.5.7-.2 1.2-.5 1.5-.7.3-.3.4-.6.4-1.1 0-.5-.2-.9-.6-1.2-.4-.3-1-.5-1.7-.5-.6 0-1.1.1-1.6.4-.4.3-.7.7-.8 1.2h.9c.1-.3.2-.5.5-.7.2-.2.5-.2.8-.2.4 0 .7.1.9.3.2.2.3.4.3.7 0 .3-.1.6-.4.8-.2.2-.6.4-1.2.6-.7.2-1.1.5-1.4.8-.3.3-.4.7-.4 1.2 0 .6.2 1.1.6 1.4.4.3 1 .5 1.7.5.7 0 1.3-.2 1.7-.5.4-.3.7-.8.8-1.4h-.9c-.1.4-.3.7-.5.8-.2.2-.5.3-.8.3zm3.7-.6l-.6-3.7h-.9l-1.3 5h1l.2-1.3h1.6l.2 1.3h1l-1.2-5zm-1.4-1h1.2l-.6-2.3-.6 2.3zm5.6-2.7h-1.1l-1.1 3.2-1.1-3.2h-1.1v5h.9v-3.7l1 3h.7l1-3v3.7h.9v-5z" />
    </svg>
  );
}

export function GoogleLogo({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
        fill="#EA4335"
      />
    </svg>
  );
}

export function DellLogo({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18.2c-4.52 0-8.2-3.68-8.2-8.2S7.48 3.8 12 3.8s8.2 3.68 8.2 8.2-3.68 8.2-8.2 8.2zm-5.7-4.7h1.4c1.6 0 2.6-.9 2.6-2.3 0-1.4-1-2.3-2.6-2.3H6.3v4.6zm1.3-3.4c.8 0 1.3.4 1.3 1.1s-.5 1.1-1.3 1.1h-.3v-2.2h.3zm3.7 3.4l1.3-4.6h1.2l-1.3 4.6h-1.2zm3.3 0h1.3v-4.6H14.6v4.6zm3 0h1.3v-4.6h-1.3v4.6z" />
    </svg>
  );
}

export function HpLogo({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-.9 15.2l1.8-8.4h1.4l-.6 2.7h1.5c1.4 0 2.3.9 1.9 2.4-.4 1.7-1.9 3.3-3.7 3.3H11.1zm-3.6 0l1.8-8.4h1.4l-.6 2.7h1.5c1.4 0 2.3.9 1.9 2.4-.4 1.7-1.9 3.3-3.7 3.3H7.5zm2.4-2.1h1c.9 0 1.6-.7 1.8-1.6.2-.9-.3-1.4-1.2-1.4h-1l-.6 3zm3.6 0h1c.9 0 1.6-.7 1.8-1.6.2-.9-.3-1.4-1.2-1.4h-1l-.6 3z" />
    </svg>
  );
}

export function LenovoLogo({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="1.5" y="5.5" width="21" height="13" rx="2" fill="#E2231A" />
      <path
        d="M4.5 8.5h1.3v5.8h1.8v1.2H4.5v-7zm3.8 3.5c0-1.4.9-2.2 2.2-2.2s2.1.8 2.1 2.2v.4h-3.1c.1.6.5 1 1.2 1 .5 0 .9-.2 1.1-.5l.8.6c-.4.6-1.1.9-1.9.9-1.4 0-2.4-.9-2.4-2.4zm3.1-.3c0-.6-.4-.9-1-.9s-1 .3-1.1.9h2.1zm2.3-1.2h1.1v.7c.3-.5.8-.8 1.5-.8 1.2 0 1.9.8 1.9 2.1v3.2h-1.2v-3c0-.7-.4-1.1-1-1.1-.6 0-1.1.4-1.1 1.1v3h-1.2v-5.2z"
        fill="white"
      />
    </svg>
  );
}

export function GarminLogo({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2L2 20.5h20L12 2zm0 5.2l5.7 10.8H6.3L12 7.2z" fill="#007CC3" />
    </svg>
  );
}

export function AnkerLogo({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path
        d="M13.5 2L5 13h5.5l-1.5 9 9-11.5h-5.5L13.5 2z"
        fill="#00A0E9"
      />
    </svg>
  );
}

export function OnePlusLogo({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="2" y="2" width="20" height="20" rx="3.5" fill="#EB0028" />
      <path
        d="M10.2 6.5h1.8v10.5h-1.8V8.6l-1.2.7-.8-1.3 2-1.5zm5.3 4h1.7v2.1h2.1v1.7h-2.1v2.1h-1.7v-2.1h-2.1v-1.7h2.1v-2.1z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

export function XiaomiLogo({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="2" y="2" width="20" height="20" rx="5" fill="#FF6900" />
      <path
        d="M6.5 7h4v4.5c0 .6.4 1 1 1s1-.4 1-1V7h2v6c0 1.7-1.3 3-3 3-1.4 0-2.5-.9-2.9-2.2-.4 1.3-1.5 2.2-2.9 2.2h-1V7h1.8v7.2h.1c.6 0 1-.4 1-1V7zm10.5 0h2v9h-2V7z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

export function MicrosoftLogo({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="2" y="2" width="9.5" height="9.5" fill="#F25022" />
      <rect x="12.5" y="2" width="9.5" height="9.5" fill="#7FBA00" />
      <rect x="2" y="12.5" width="9.5" height="9.5" fill="#00A4EF" />
      <rect x="12.5" y="12.5" width="9.5" height="9.5" fill="#FFB900" />
    </svg>
  );
}

export function SonyLogo({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M4 10.2c0-1.2 1-1.7 2.5-1.7 1.5 0 2.4.5 2.6 1.4h-1.2c-.2-.4-.6-.6-1.4-.6-.8 0-1.2.3-1.2.7 0 .5.4.7 1.4.9 1.6.3 2.5.8 2.5 1.9 0 1.2-1 1.8-2.6 1.8-1.6 0-2.6-.6-2.8-1.5h1.2c.2.4.7.7 1.6.7.8 0 1.3-.3 1.3-.8 0-.5-.4-.7-1.5-.9-1.5-.4-2.4-.8-2.4-1.9zm7.5 1.8c0-1.8 1-2.6 2.3-2.6 1.3 0 2.3.8 2.3 2.6 0 1.8-1 2.6-2.3 2.6-1.3 0-2.3-.8-2.3-2.6zm3.4 0c0-1.2-.4-1.7-1.1-1.7-.7 0-1.1.5-1.1 1.7 0 1.2.4 1.7 1.1 1.7.7 0 1.1-.5 1.1-1.7zm3.8-3.3h1.2l2.3 3.6v-3.6h1.2v5.6h-1.2l-2.3-3.6v3.6h-1.2V8.7z" />
    </svg>
  );
}

export function TagBrandIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
      <line x1="7" y1="7" x2="7.01" y2="7" />
    </svg>
  );
}

export function BrandLogo({ name, className = "h-4 w-4" }: { name: string; className?: string }) {
  const clean = name.trim().toLowerCase();
  switch (clean) {
    case "apple":
      return <AppleLogo className={className} />;
    case "samsung":
      return <SamsungLogo className={className} />;
    case "google":
      return <GoogleLogo className={className} />;
    case "dell":
      return <DellLogo className={className} />;
    case "hp":
      return <HpLogo className={className} />;
    case "lenovo":
      return <LenovoLogo className={className} />;
    case "garmin":
      return <GarminLogo className={className} />;
    case "anker":
      return <AnkerLogo className={className} />;
    case "oneplus":
      return <OnePlusLogo className={className} />;
    case "xiaomi":
      return <XiaomiLogo className={className} />;
    case "microsoft":
      return <MicrosoftLogo className={className} />;
    case "sony":
      return <SonyLogo className={className} />;
    default:
      return <TagBrandIcon className={className} />;
  }
}
