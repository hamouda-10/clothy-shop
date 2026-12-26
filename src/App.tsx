import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GARMENTS, INITIAL_CART_ITEMS } from './data/catalog';
import { startSpritePipeline } from './lib/spriteLoader';
import { useLoamyMetrics } from './lib/viewport';
import {
  CartCheckoutDrawer,
  type CartItem,
  type CompletedOrder,
} from './components/CartCheckoutDrawer';
import { CursorLabel, type CursorMode } from './components/CursorLabel';
import { Navbar } from './components/Navbar';
import { ShopCatalog } from './components/ShopCatalog';
import { TheLooks } from './components/TheLooks';
import { TheShed, type AddToToteRequest } from './components/TheShed';
import { ToteOverlay } from './components/ToteOverlay';

const CART_STORAGE_KEY = 'loamy_ar_cart_v1';
const ORDERS_STORAGE_KEY = 'loamy_ar_orders_v1';

function loadInitialCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CartItem[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return INITIAL_CART_ITEMS.map((it) => ({
    key: `${it.garmentId}:${it.size}`,
    garmentId: it.garmentId,
    size: it.size,
    qty: it.qty,
  }));
}

function loadInitialOrders(): CompletedOrder[] {
  try {
    const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CompletedOrder[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

export default function App() {
  const metrics = useLoamyMetrics();

  const [cart, setCart] = useState<CartItem[]>(loadInitialCart);
  const [orders, setOrders] = useState<CompletedOrder[]>(loadInitialOrders);
  const [cartOpen, setCartOpen] = useState(false);
  const [popKey, setPopKey] = useState(0);
  const [openGarmentId, setOpenGarmentId] = useState<number | null>(null);
  const [cursorMode, setCursorMode] = useState<CursorMode>('none');

  const [selectedSizes, setSelectedSizes] = useState<Record<number, string>>(() =>
    Object.fromEntries(GARMENTS.map((g) => [g.id, g.defaultSize]))
  );

  // Tote animation queue
  const [activeBatch, setActiveBatch] = useState<AddToToteRequest[] | null>(null);
  const queueRef = useRef<AddToToteRequest[][]>([]);
  const busyIdsRef = useRef<Set<number>>(new Set());
  const [busyGarmentIds, setBusyGarmentIds] = useState<Set<number>>(new Set());

  const counterRef = useRef<HTMLSpanElement | null>(null);
  const shedSectionRef = useRef<HTMLElement | null>(null);

  // Start progressive Web Worker sprite pipeline immediately
  useEffect(() => {
    startSpritePipeline();
  }, []);

  // Persist cart & orders to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch {
      // ignore
    }
  }, [orders]);

  const totalCount = useMemo(
    () => cart.reduce((sum, it) => sum + it.qty, 0),
    [cart]
  );

  const handleSelectSize = useCallback((id: number, size: string) => {
    setSelectedSizes((prev) => ({ ...prev, [id]: size }));
  }, []);

  const syncBusy = () => setBusyGarmentIds(new Set(busyIdsRef.current));

  const enqueueBatch = useCallback((reqs: AddToToteRequest[]) => {
    const filtered = reqs.filter((r) => !busyIdsRef.current.has(r.garment.id));
    if (filtered.length === 0) return;
    filtered.forEach((r) => busyIdsRef.current.add(r.garment.id));
    syncBusy();

    setActiveBatch((current) => {
      if (current === null) {
        return filtered;
      }
      queueRef.current.push(filtered);
      return current;
    });
  }, []);

  const handleRequestAdd = useCallback(
    (req: AddToToteRequest) => {
      enqueueBatch([req]);
    },
    [enqueueBatch]
  );

  const handleRequestKit = useCallback(
    (reqs: AddToToteRequest[]) => {
      enqueueBatch(reqs);
    },
    [enqueueBatch]
  );

  const handleItemLanded = useCallback((req: AddToToteRequest) => {
    const key = `${req.garment.id}:${req.size}`;
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.key === key);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + req.qty };
        return next;
      }
      return [
        ...prev,
        { key, garmentId: req.garment.id, size: req.size, qty: req.qty },
      ];
    });
    setPopKey((k) => k + 1);
  }, []);

  const handleBatchComplete = useCallback(() => {
    setActiveBatch((finished) => {
      finished?.forEach((r) => busyIdsRef.current.delete(r.garment.id));
      syncBusy();
      const next = queueRef.current.shift() ?? null;
      return next;
    });
  }, []);

  const handleUpdateQty = useCallback((key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((it) => (it.key === key ? { ...it, qty: it.qty + delta } : it))
        .filter((it) => it.qty > 0)
    );
  }, []);

  const handleRemoveItem = useCallback((key: string) => {
    setCart((prev) => prev.filter((it) => it.key !== key));
  }, []);

  const handleClearCart = useCallback(() => {
    setCart([]);
  }, []);

  const handleOrderCreated = useCallback((order: CompletedOrder) => {
    setOrders((prev) => [order, ...prev]);
  }, []);

  const handleInspectInShed = useCallback((id: number) => {
    setOpenGarmentId(id);
    shedSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const handleScrollToShop = useCallback(() => {
    document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#ece8e6] text-[#12161c]">
      <Navbar
        totalCount={totalCount}
        popKey={popKey}
        isCompact={metrics.isCompact}
        onOpenCart={() => setCartOpen(true)}
        counterRef={counterRef}
        onHoverClear={() => setCursorMode('none')}
      />

      <main>
        <TheShed
          metrics={metrics}
          openGarmentId={openGarmentId}
          onOpenGarment={setOpenGarmentId}
          selectedSizes={selectedSizes}
          onSelectSize={handleSelectSize}
          onRequestAdd={handleRequestAdd}
          busyGarmentIds={busyGarmentIds}
          toteActive={activeBatch !== null}
          onCursorMode={setCursorMode}
          onSectionScrollToShop={handleScrollToShop}
          sectionRef={shedSectionRef}
        />

        <TheLooks
          metrics={metrics}
          selectedSizes={selectedSizes}
          onSelectSize={handleSelectSize}
          onRequestAdd={handleRequestAdd}
          onRequestKit={handleRequestKit}
          busyGarmentIds={busyGarmentIds}
          toteActive={activeBatch !== null}
          onCursorMode={setCursorMode}
          onInspectGarment={handleInspectInShed}
        />

        <ShopCatalog
          selectedSizes={selectedSizes}
          onSelectSize={handleSelectSize}
          onRequestAdd={handleRequestAdd}
          onInspectInShed={handleInspectInShed}
          busyGarmentIds={busyGarmentIds}
        />
      </main>

      <ToteOverlay
        metrics={metrics}
        activeBatch={activeBatch}
        counterRef={counterRef}
        onItemLanded={handleItemLanded}
        onBatchComplete={handleBatchComplete}
      />

      <CursorLabel
        mode={cartOpen ? 'none' : cursorMode}
        enabled={!metrics.isCompact && !metrics.reducedMotion}
      />

      <CartCheckoutDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
        orders={orders}
        onOrderCreated={handleOrderCreated}
      />
    </div>
  );
}
