import React, { useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Minus, Plus, RotateCw, Search } from 'lucide-react';
import {
  CATEGORIES,
  GARMENTS,
  type Garment,
  type GarmentCategory,
} from '../data/catalog';
import { formatEGP } from '../lib/format';
import { CanvasSprite } from './CanvasSprite';
import type { AddToToteRequest } from './TheShed';

interface ShopCatalogProps {
  selectedSizes: Record<number, string>;
  onSelectSize: (id: number, size: string) => void;
  onRequestAdd: (req: AddToToteRequest) => void;
  onInspectInShed: (id: number) => void;
  busyGarmentIds: Set<number>;
}

type SortKey = 'featured' | 'price-asc' | 'price-desc';

export const ShopCatalog: React.FC<ShopCatalogProps> = ({
  selectedSizes,
  onSelectSize,
  onRequestAdd,
  onInspectInShed,
  busyGarmentIds,
}) => {
  const [category, setCategory] = useState<'الكل' | GarmentCategory>('الكل');
  const [sortBy, setSortBy] = useState<SortKey>('featured');
  const [query, setQuery] = useState('');
  const [flippedIds, setFlippedIds] = useState<Record<number, boolean>>({});
  const [qtys, setQtys] = useState<Record<number, number>>({});
  const [phases, setPhases] = useState<Record<number, 'idle' | 'adding' | 'added'>>({});
  const cardImgRefs = useRef<Record<number, HTMLDivElement | null>>({});

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = { الكل: GARMENTS.length };
    for (const g of GARMENTS) {
      map[g.category] = (map[g.category] ?? 0) + 1;
    }
    return map;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = GARMENTS.filter((g) => {
      const catOk = category === 'الكل' || g.category === category;
      if (!catOk) return false;
      if (!q) return true;
      return (
        g.name.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q) ||
        g.colorName.toLowerCase().includes(q) ||
        g.composition.toLowerCase().includes(q)
      );
    });

    if (sortBy === 'price-asc') {
      list = [...list].sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-desc') {
      list = [...list].sort((a, b) => b.price - a.price);
    }
    return list;
  }, [category, query, sortBy]);

  const handleAdd = (g: Garment) => {
    if (busyGarmentIds.has(g.id)) return;
    const rect =
      cardImgRefs.current[g.id]?.getBoundingClientRect() ??
      new DOMRect(window.innerWidth / 2, window.innerHeight / 2, 160, 200);
    const size = selectedSizes[g.id] ?? g.defaultSize;
    const qty = qtys[g.id] ?? 1;
    onRequestAdd({
      garment: g,
      size,
      qty,
      sourceRect: rect,
      sourceSection: 'catalog',
      onPhaseChange: (phase) => setPhases((prev) => ({ ...prev, [g.id]: phase })),
    });
  };

  return (
    <section
      id="shop"
      dir="rtl"
      aria-label="المتجر الكامل"
      className="relative w-full py-20 md:py-28"
      style={{
        backgroundColor: 'var(--bg)',
        paddingInline: 'var(--margin)',
        borderTop: '1px solid var(--line-soft)',
      }}
    >
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8" style={{ borderBottom: '1px solid var(--line)' }}>
        <div>
          <div className="loamy-cap text-[#12161c]/70 mb-2">
            التشكيلة الكاملة · {filtered.length} قطعة متوفرة
          </div>
          <h2
            className="font-ruqaa font-bold text-[#12161c] leading-none"
            style={{ fontSize: 'clamp(2.6rem, 5vw, 4.4rem)' }}
          >
            المتجر
          </h2>
        </div>

        <p className="text-[#12161c]/80 max-w-md text-sm md:text-base leading-relaxed m-0">
          تصفّح وقارن بين أكثر من قطعة من نفس النوع، واختر المقاس والكمية المناسبة. الأسعار شاملة الضريبة بالجنيه المصري مع الدفع عند الاستلام، إنستاباي، المحافظ الإلكترونية، البطاقات، وفوري.
        </p>
      </div>

      {/* Interactive Filter Tabs + Search & Sort */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 py-6" style={{ borderBottom: '1px solid var(--line-soft)' }}>
        <div
          role="tablist"
          aria-label="تصنيف المنتجات"
          className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
        >
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setCategory(cat)}
                className="whitespace-nowrap shrink-0 px-4 py-2 text-xs md:text-sm font-semibold cursor-pointer transition-colors"
                style={{
                  border: active ? '1px solid #12161c' : '1px solid rgba(18,22,28,0.28)',
                  backgroundColor: active ? '#12161c' : 'transparent',
                  color: active ? '#ffffff' : '#12161c',
                }}
              >
                {cat} <span className="opacity-65 tabular-nums mr-1">({categoryCounts[cat] ?? 0})</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="relative flex-1 sm:w-56">
            <Search
              size={15}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#12161c]/55 pointer-events-none"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث بالاسم أو الخامة..."
              className="w-full h-10 pr-9 pl-3 bg-transparent text-sm text-[#12161c] placeholder:text-[#12161c]/45"
              style={{ border: '1px solid rgba(18,22,28,0.4)' }}
            />
          </div>

          <select
            aria-label="ترتيب المنتجات"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="h-10 px-3 bg-[#ece8e6] text-sm font-medium text-[#12161c] cursor-pointer"
            style={{ border: '1px solid rgba(18,22,28,0.4)' }}
          >
            <option value="featured">الترتيب المقترح</option>
            <option value="price-asc">الأقل سعراً</option>
            <option value="price-desc">الأعلى سعراً</option>
          </select>
        </div>
      </div>

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <div className="py-20 text-center">
          <p className="font-ruqaa text-2xl text-[#12161c] mb-3">
            لا توجد قطع مطابقة لبحثك
          </p>
          <button
            type="button"
            onClick={() => {
              setCategory('الكل');
              setQuery('');
            }}
            className="loamy-btn-outline px-6"
          >
            عرض جميع المنتجات
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-8 gap-y-12 pt-10">
          {filtered.map((g) => {
            const isBack = Boolean(flippedIds[g.id]);
            const selSize = selectedSizes[g.id] ?? g.defaultSize;
            const q = qtys[g.id] ?? 1;
            const phase = phases[g.id] ?? 'idle';

            return (
              <article
                key={g.id}
                className="flex flex-col justify-between group"
                style={{ borderBottom: '1px solid var(--line-soft)', paddingBottom: '22px' }}
              >
                <div>
                  {/* Garment visual stage */}
                  <div
                    ref={(el) => {
                      cardImgRefs.current[g.id] = el;
                    }}
                    className="relative w-full flex items-center justify-center overflow-hidden mb-4"
                    style={{
                      aspectRatio: '4 / 5',
                      backgroundColor: 'rgba(18, 22, 28, 0.035)',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setFlippedIds((prev) => ({ ...prev, [g.id]: !prev[g.id] }))}
                      aria-label={`اقلب ${g.name}`}
                      className="w-full h-full p-6 border-0 bg-transparent cursor-pointer flex items-center justify-center transition-transform duration-300 group-hover:-translate-y-1"
                    >
                      <CanvasSprite
                        spriteKey={isBack ? `g-back-${g.id}` : `g-front-${g.id}`}
                        shadow
                        ariaLabel={`${g.name} - ${isBack ? 'الظهر' : 'الواجهة'}`}
                        className="max-w-full max-h-full w-auto h-full object-contain pointer-events-none"
                      />
                    </button>

                    {/* Top quick actions */}
                    <button
                      type="button"
                      onClick={() => setFlippedIds((prev) => ({ ...prev, [g.id]: !prev[g.id] }))}
                      title={isBack ? 'عرض الواجهة' : 'عرض الظهر'}
                      aria-label={isBack ? 'عرض الواجهة' : 'عرض الظهر'}
                      className="absolute top-3 left-3 w-8 h-8 flex items-center justify-center bg-[#ece8e6]/90 text-[#12161c] hover:bg-[#12161c] hover:text-white transition-colors cursor-pointer"
                      style={{ border: '1px solid rgba(18,22,28,0.22)' }}
                    >
                      <RotateCw size={14} />
                    </button>

                    <button
                      type="button"
                      onClick={() => onInspectInShed(g.id)}
                      className="absolute bottom-3 left-3 px-2.5 py-1 flex items-center gap-1 bg-[#ece8e6]/95 text-[#12161c] hover:bg-[#b3121d] hover:text-white transition-colors text-[11px] font-semibold cursor-pointer"
                      style={{ border: '1px solid rgba(18,22,28,0.2)' }}
                    >
                      <span>على العلاقة</span>
                      <ArrowUpRight size={12} />
                    </button>
                  </div>

                  {/* Clean unboxed metadata */}
                  <div className="flex items-center justify-between text-xs text-[#12161c]/70 mb-1">
                    <div className="flex items-center gap-1.5">
                      <span>{g.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{g.colorName}</span>
                    </div>
                    <span
                      className="inline-block w-3 h-3 shrink-0"
                      style={{
                        backgroundColor: g.colorHex,
                        border: '1px solid rgba(18,22,28,0.25)',
                      }}
                      title={g.colorName}
                    />
                  </div>

                  <div className="flex items-baseline justify-between gap-2 mb-1.5">
                    <h3 className="font-ruqaa font-bold text-2xl text-[#12161c] leading-snug m-0">
                      {g.name}
                    </h3>
                    <span className="font-bold text-base text-[#12161c] tabular-nums shrink-0">
                      {formatEGP(g.price)}
                    </span>
                  </div>

                  <p className="text-xs text-[#12161c]/75 leading-relaxed mb-4">
                    {g.shortText}
                  </p>
                </div>

                {/* Purchase Controls */}
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1 flex-wrap">
                      {g.sizes.map((s) => {
                        const act = selSize === s;
                        return (
                          <button
                            key={s}
                            type="button"
                            aria-pressed={act}
                            onClick={() => onSelectSize(g.id, s)}
                            className={`loamy-size ${act ? 'is-selected' : ''}`}
                            style={{ minWidth: 30, height: 28, paddingInline: 4, fontSize: 11 }}
                          >
                            {s}
                          </button>
                        );
                      })}
                    </div>

                    <div
                      className="inline-flex items-center shrink-0"
                      style={{ border: '1px solid rgba(18,22,28,0.45)', height: 28 }}
                    >
                      <button
                        type="button"
                        aria-label={`تقليل كمية ${g.name}`}
                        onClick={() => setQtys((p) => ({ ...p, [g.id]: Math.max(1, (p[g.id] ?? 1) - 1) }))}
                        className="w-6 h-full flex items-center justify-center hover:bg-[#12161c] hover:text-white transition-colors cursor-pointer"
                      >
                        <Minus size={11} />
                      </button>
                      <span className="w-6 text-center text-xs font-semibold tabular-nums">{q}</span>
                      <button
                        type="button"
                        aria-label={`زيادة كمية ${g.name}`}
                        onClick={() => setQtys((p) => ({ ...p, [g.id]: Math.min(g.inStock, (p[g.id] ?? 1) + 1) }))}
                        className="w-6 h-full flex items-center justify-center hover:bg-[#12161c] hover:text-white transition-colors cursor-pointer"
                      >
                        <Plus size={11} />
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleAdd(g)}
                    disabled={busyGarmentIds.has(g.id)}
                    className={`loamy-btn w-full ${
                      phase === 'adding' ? 'is-adding' : phase === 'added' ? 'is-added' : ''
                    }`}
                    style={{ height: 42 }}
                  >
                    {phase === 'adding'
                      ? 'جاري الإضافة...'
                      : phase === 'added'
                        ? 'أُضيفت إلى الحقيبة ✓'
                        : q > 1
                          ? `أضف ${q} قطع · ${formatEGP(g.price * q)}`
                          : 'أضف إلى الحقيبة'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Minimal Editorial Footer */}
      <footer
        className="mt-24 pt-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 text-xs text-[#12161c]/75"
        style={{ borderTop: '1px solid var(--line)' }}
      >
        <div className="flex items-center gap-4">
          <span className="font-ruqaa font-bold text-3xl text-[#12161c]">لومي</span>
          <span>ملابس عمل الحدائق · تسوّق بالجنيه المصري</span>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <span>الدفع عند الاستلام</span>
          <span aria-hidden="true">·</span>
          <span>إنستاباي</span>
          <span aria-hidden="true">·</span>
          <span>فودافون وأورانج كاش</span>
          <span aria-hidden="true">·</span>
          <span>فيزا / ميزة</span>
          <span aria-hidden="true">·</span>
          <span>فوري</span>
        </div>
      </footer>
    </section>
  );
};
