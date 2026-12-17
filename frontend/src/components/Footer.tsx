import { BRAND_NAME, BRAND_TAGLINE, BrandLogo } from './BrandLogo';

export function Footer({ compact = false }: { compact?: boolean }) {
  return (
    <footer className="border-t border-line bg-surface">
      <div
        className={
          compact
            ? 'px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-fg-3'
            : 'max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-fg-3'
        }
      >
        <div className="flex items-center gap-2">
          <BrandLogo size={20} />
          <span className="font-semibold text-fg">{BRAND_NAME}</span>
          <span>· {BRAND_TAGLINE}</span>
        </div>
        <div className="text-center sm:text-right">
          © 2026 {BRAND_NAME}. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
