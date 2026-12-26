import React, { useEffect, useRef, useState } from 'react';
import { formatItemsCountArabic } from '../lib/format';

interface NavbarProps {
  totalCount: number;
  popKey: number;
  isCompact: boolean;
  onOpenCart: () => void;
  counterRef: React.RefObject<HTMLSpanElement | null>;
  onHoverClear: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  totalCount,
  popKey,
  isCompact,
  onOpenCart,
  counterRef,
  onHoverClear,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    const timer = setTimeout(() => window.addEventListener('click', onClick), 0);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('click', onClick);
    };
  }, [menuOpen]);

  const scrollTo = (id: string) => {
    setMenuOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <header
      onMouseEnter={onHoverClear}
      className="fixed top-0 inset-x-0 z-[900] flex items-center justify-between gap-4"
      style={{
        height: isCompact ? 'calc(58 * var(--u))' : 'calc(74 * var(--u))',
        paddingInline: 'var(--margin)',
        backgroundColor: 'var(--bg)',
      }}
    >
      {/* Zone 1: Brand wordmark in Arabic Ruq'ah */}
      <a
        href="#shed"
        onClick={(e) => {
          e.preventDefault();
          scrollTo('shed');
        }}
        className="font-ruqaa font-bold text-[#12161c] whitespace-nowrap shrink-0 leading-none select-none"
        style={{
          fontSize: isCompact ? 'calc(30 * var(--u))' : 'calc(38 * var(--u))',
          letterSpacing: '-0.02em',
        }}
      >
        لومي
      </a>

      {/* Zone 2: Clean single-line navigation links (desktop) */}
      {!isCompact && (
        <nav
          aria-label="التنقل الرئيسي"
          className="flex items-center gap-8"
        >
          {[
            { id: 'shed', label: 'المخزن' },
            { id: 'looks', label: 'الإطلالات' },
            { id: 'shop', label: 'المتجر' },
          ].map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={(e) => {
                e.preventDefault();
                scrollTo(item.id);
              }}
              className="loamy-cap text-[#12161c] hover:text-[#b3121d] transition-colors whitespace-nowrap shrink-0 relative py-1"
            >
              {item.label}
            </a>
          ))}
        </nav>
      )}

      {/* Zone 3: Tote counter + animated menu trigger */}
      <div className="flex items-center shrink-0" style={{ gap: isCompact ? 'calc(18 * var(--u))' : 'calc(34 * var(--u))' }}>
        <button
          type="button"
          onClick={onOpenCart}
          className="flex items-center gap-2.5 cursor-pointer group whitespace-nowrap shrink-0"
          aria-label={`افتح الحقيبة، فيها ${formatItemsCountArabic(totalCount)}`}
        >
          <span className="loamy-cap text-[#12161c] group-hover:text-[#b3121d] transition-colors">
            الحقيبة
          </span>
          <span
            ref={counterRef}
            key={popKey}
            aria-live="polite"
            className={`inline-flex items-center justify-center text-white font-bold tabular-nums bg-[#b3121d] ${
              popKey > 0 ? 'animate-counter-pop' : ''
            }`}
            style={{
              width: '2.1em',
              height: '2.1em',
              fontSize: 'max(11px, calc(12 * var(--u)))',
              lineHeight: 1,
            }}
          >
            {totalCount}
          </span>
        </button>

        {/* Menu toggle button: two 1.5px ink lines turning into an X */}
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label={menuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
            aria-expanded={menuOpen}
            className="flex flex-col items-center justify-center cursor-pointer shrink-0"
            style={{
              width: 'max(32px, calc(34 * var(--u)))',
              height: 'max(32px, calc(34 * var(--u)))',
            }}
          >
            <span
              className="block bg-[#12161c] transition-transform duration-300 ease-out"
              style={{
                width: 'max(28px, calc(34 * var(--u)))',
                height: '1.5px',
                transform: menuOpen
                  ? 'translateY(4.75px) rotate(45deg)'
                  : 'translateY(-4px)',
              }}
            />
            <span
              className="block bg-[#12161c] transition-transform duration-300 ease-out"
              style={{
                width: 'max(28px, calc(34 * var(--u)))',
                height: '1.5px',
                transform: menuOpen
                  ? 'translateY(3.25px) rotate(-45deg)'
                  : 'translateY(4px)',
              }}
            />
          </button>

          {/* Dropdown ink panel */}
          <div
            aria-hidden={!menuOpen}
            className="absolute left-0 bg-[#12161c] text-white transition-all duration-250 ease-out"
            style={{
              top: isCompact ? 'calc(44 * var(--u))' : 'calc(54 * var(--u))',
              minWidth: isCompact ? '210px' : '240px',
              padding: '22px 26px',
              opacity: menuOpen ? 1 : 0,
              transform: menuOpen ? 'translateY(0)' : 'translateY(-8px)',
              pointerEvents: menuOpen ? 'auto' : 'none',
              zIndex: 910,
            }}
          >
            <div className="flex flex-col gap-3 text-right">
              {[
                { id: 'shed', label: 'المخزن' },
                { id: 'looks', label: 'الإطلالات' },
                { id: 'shop', label: 'المتجر الكامل' },
              ].map((link) => (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => scrollTo(link.id)}
                  className="font-ruqaa font-bold text-right text-white hover:text-[#ff9a94] transition-colors cursor-pointer whitespace-nowrap"
                  style={{
                    fontSize: 'max(24px, calc(30 * var(--u)))',
                    lineHeight: 1.3,
                  }}
                >
                  {link.label}
                </button>
              ))}
              <div
                className="my-1"
                style={{ borderTop: '1px solid rgba(255,255,255,0.18)' }}
              />
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenCart();
                }}
                className="loamy-cap text-right text-white/90 hover:text-[#ff9a94] transition-colors cursor-pointer flex items-center justify-between"
              >
                <span>إتمام الطلب</span>
                <span className="tabular-nums">({totalCount})</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
