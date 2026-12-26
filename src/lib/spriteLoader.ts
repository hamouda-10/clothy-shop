import {
  GARMENTS,
  LOOKS,
  SHEETS,
  TOTE_BOXES,
  type CropBox,
  type HangerClip,
  type SheetKey,
} from '../data/catalog';

export type SpriteMap = Map<string, ImageBitmap | HTMLCanvasElement>;

type Listener = (key: string) => void;

const sprites: SpriteMap = new Map();
const spriteQuality: Map<string, number> = new Map(); // 1 = half, 2 = full
const listeners = new Set<Listener>();
let bootPromise: Promise<void> | null = null;
let frontReadyPromise: Promise<void> | null = null;
let resolveFrontReady: (() => void) | null = null;

export function getSprite(key: string): ImageBitmap | HTMLCanvasElement | undefined {
  return sprites.get(key);
}

export function subscribeSprite(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function emit(key: string) {
  listeners.forEach((fn) => fn(key));
}

function setSprite(key: string, img: ImageBitmap | HTMLCanvasElement, quality: number) {
  const prevQ = spriteQuality.get(key) ?? 0;
  if (quality < prevQ) return;
  sprites.set(key, img);
  spriteQuality.set(key, quality);
  emit(key);
}

export function onFrontGarmentsReady(): Promise<void> {
  if (!frontReadyPromise) {
    frontReadyPromise = new Promise<void>((res) => {
      resolveFrontReady = res;
    });
  }
  return frontReadyPromise;
}

interface CropTask {
  key: string;
  box: CropBox;
  clip?: HangerClip;
  clippedKey?: string;
}

function getSheetTasks(sheetKey: SheetKey): CropTask[] {
  const tasks: CropTask[] = [];
  if (sheetKey === 'ga' || sheetKey === 'gb') {
    for (const g of GARMENTS) {
      if (g.frontSheet === sheetKey) {
        tasks.push({
          key: `g-front-${g.id}`,
          box: g.frontBox,
          clip: g.clip,
          clippedKey: `g-front-clip-${g.id}`,
        });
      }
    }
  } else if (sheetKey === 'ba' || sheetKey === 'bb') {
    for (const g of GARMENTS) {
      if (g.backSheet === sheetKey) {
        tasks.push({
          key: `g-back-${g.id}`,
          box: g.backBox,
        });
      }
    }
  } else if (sheetKey === 'fa' || sheetKey === 'fb') {
    for (const l of LOOKS) {
      if (l.frontSheet === sheetKey) {
        tasks.push({ key: `m-front-${l.id}`, box: l.frontBox });
      }
    }
  } else if (sheetKey === 'ka' || sheetKey === 'kb') {
    for (const l of LOOKS) {
      if (l.backSheet === sheetKey) {
        tasks.push({ key: `m-back-${l.id}`, box: l.backBox });
      }
    }
  } else if (sheetKey === 'to') {
    tasks.push({ key: 'tote-full', box: TOTE_BOXES.tote });
    tasks.push({ key: 'hanger-wood', box: TOTE_BOXES.woodHanger });
    tasks.push({ key: 'hanger-clip', box: TOTE_BOXES.clipHanger });
  } else if (sheetKey === 'bu') {
    for (const g of GARMENTS) {
      tasks.push({ key: `bunch-${g.id}`, box: g.bunchBox });
    }
  }
  return tasks;
}

function applyHangerClip(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  w: number,
  h: number,
  clip: HangerClip
) {
  const s = w / 460;
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  if (clip.type === 'neck') {
    const lx = clip.left * s;
    const rx = clip.right * s;
    const sideY = clip.sideLow * s;
    const centreY = clip.centre * s;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w, 0);
    ctx.lineTo(w, sideY);
    ctx.lineTo(rx, sideY);
    ctx.quadraticCurveTo((lx + rx) / 2, centreY, lx, sideY);
    ctx.lineTo(0, sideY);
    ctx.closePath();
    ctx.fill();
  } else if (clip.type === 'flat') {
    ctx.fillRect(0, 0, w, clip.y * s);
  } else if (clip.type === 'polygon') {
    // Keep only inside the polygon by switching to destination-in
    ctx.globalCompositeOperation = 'destination-in';
    ctx.beginPath();
    clip.points.forEach(([px, py], i) => {
      if (i === 0) ctx.moveTo(px * s, py * s);
      else ctx.lineTo(px * s, py * s);
    });
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function makeFrontToteWall(src: ImageBitmap | HTMLCanvasElement): HTMLCanvasElement {
  const w = src.width;
  const h = src.height;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const rimY = h * 0.392;
  ctx.drawImage(src, 0, 0);
  // Punch out everything above the front rim so garments visibly drop inside the bag
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w, 0);
  ctx.lineTo(w, rimY);
  // Slight gentle dip matching the canvas tote opening
  ctx.quadraticCurveTo(w * 0.5, rimY + h * 0.018, 0, rimY);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  return canvas;
}

const WORKER_SRC = `
self.onmessage = async (e) => {
  const { sheetKey, url, refWidth, refHeight, tasks, quality } = e.data;
  try {
    const res = await fetch(url, { mode: 'cors' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const blob = await res.blob();
    const sheet = await createImageBitmap(blob);
    const sxRatio = sheet.width / refWidth;
    const syRatio = sheet.height / refHeight;
    const results = [];
    const transfers = [];
    for (const t of tasks) {
      const [l, tp, r, b] = t.box;
      const sx = Math.max(0, Math.round(l * sxRatio));
      const sy = Math.max(0, Math.round(tp * syRatio));
      const sw = Math.max(1, Math.min(sheet.width - sx, Math.round((r - l) * sxRatio)));
      const sh = Math.max(1, Math.min(sheet.height - sy, Math.round((b - tp) * syRatio)));
      const canvas = new OffscreenCanvas(sw, sh);
      const ctx = canvas.getContext('2d');
      ctx.drawImage(sheet, sx, sy, sw, sh, 0, 0, sw, sh);
      const bmp = canvas.transferToImageBitmap();
      results.push({ key: t.key, bitmap: bmp });
      transfers.push(bmp);
    }
    sheet.close();
    self.postMessage({ sheetKey, quality, results }, transfers);
  } catch (err) {
    self.postMessage({ sheetKey, quality, error: String(err) });
  }
};
`;

let worker: Worker | null = null;
let workerFailed = false;
const workerWaiters = new Map<string, { resolve: () => void; quality: number }>();

function getWorker(): Worker | null {
  if (workerFailed) return null;
  if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') {
    workerFailed = true;
    return null;
  }
  if (!worker) {
    try {
      const blob = new Blob([WORKER_SRC], { type: 'text/javascript' });
      const url = URL.createObjectURL(blob);
      worker = new Worker(url);
      worker.onmessage = (e) => {
        const { sheetKey, quality, results, error } = e.data as {
          sheetKey: SheetKey;
          quality: number;
          results?: Array<{ key: string; bitmap: ImageBitmap }>;
          error?: string;
        };
        const waiterId = `${sheetKey}:${quality}`;
        const waiter = workerWaiters.get(waiterId);
        if (error || !results) {
          workerWaiters.delete(waiterId);
          // Fallback to main thread load
          loadSheetMainThread(sheetKey, quality === 1).finally(() => waiter?.resolve());
          return;
        }
        const tasks = getSheetTasks(sheetKey);
        const taskMap = new Map(tasks.map((t) => [t.key, t]));
        for (const item of results) {
          setSprite(item.key, item.bitmap, quality);
          const task = taskMap.get(item.key);
          if (task?.clip && task.clippedKey) {
            const c = document.createElement('canvas');
            c.width = item.bitmap.width;
            c.height = item.bitmap.height;
            const ctx = c.getContext('2d')!;
            ctx.drawImage(item.bitmap, 0, 0);
            applyHangerClip(ctx, c.width, c.height, task.clip);
            setSprite(task.clippedKey, c, quality);
          }
          if (item.key === 'tote-full') {
            setSprite('tote-front', makeFrontToteWall(item.bitmap), quality);
          }
        }
        workerWaiters.delete(waiterId);
        waiter?.resolve();
      };
      worker.onerror = () => {
        workerFailed = true;
      };
    } catch {
      workerFailed = true;
      return null;
    }
  }
  return worker;
}

function loadImageCORS(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image load failed: ' + url));
    img.src = url;
  });
}

async function loadSheetMainThread(sheetKey: SheetKey, useHalf: boolean): Promise<void> {
  const def = SHEETS[sheetKey];
  const url = useHalf && def.halfUrl ? def.halfUrl : def.url;
  const quality = useHalf && def.halfUrl ? 1 : 2;
  try {
    const img = await loadImageCORS(url);
    const sxRatio = img.naturalWidth / def.width;
    const syRatio = img.naturalHeight / def.height;
    const tasks = getSheetTasks(sheetKey);
    for (const t of tasks) {
      const [l, tp, r, b] = t.box;
      const sx = Math.max(0, Math.round(l * sxRatio));
      const sy = Math.max(0, Math.round(tp * syRatio));
      const sw = Math.max(1, Math.min(img.naturalWidth - sx, Math.round((r - l) * sxRatio)));
      const sh = Math.max(1, Math.min(img.naturalHeight - sy, Math.round((b - tp) * syRatio)));
      const c = document.createElement('canvas');
      c.width = sw;
      c.height = sh;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
      setSprite(t.key, c, quality);

      if (t.clip && t.clippedKey) {
        const cc = document.createElement('canvas');
        cc.width = sw;
        cc.height = sh;
        const cctx = cc.getContext('2d')!;
        cctx.drawImage(c, 0, 0);
        applyHangerClip(cctx, sw, sh, t.clip);
        setSprite(t.clippedKey, cc, quality);
      }

      if (t.key === 'tote-full') {
        setSprite('tote-front', makeFrontToteWall(c), quality);
      }
    }
  } catch (err) {
    console.warn('[LOAMY] Sheet load skipped:', sheetKey, err);
  }
}

async function loadSheet(sheetKey: SheetKey, useHalf: boolean): Promise<void> {
  const def = SHEETS[sheetKey];
  const url = useHalf && def.halfUrl ? def.halfUrl : def.url;
  const quality = useHalf && def.halfUrl ? 1 : 2;
  const w = getWorker();
  if (!w) {
    return loadSheetMainThread(sheetKey, useHalf);
  }
  const tasks = getSheetTasks(sheetKey).map(({ key, box }) => ({ key, box }));
  return new Promise<void>((resolve) => {
    const waiterId = `${sheetKey}:${quality}`;
    workerWaiters.set(waiterId, { resolve, quality });
    w.postMessage({
      sheetKey,
      url,
      refWidth: def.width,
      refHeight: def.height,
      tasks,
      quality,
    });
  });
}

export function startSpritePipeline(): Promise<void> {
  if (bootPromise) return bootPromise;
  onFrontGarmentsReady();
  const isPhone = typeof window !== 'undefined' && window.innerWidth <= 820;

  bootPromise = (async () => {
    // 1. Half-size front garments first for instant first paint
    await Promise.all([loadSheet('ga', true), loadSheet('gb', true)]);
    resolveFrontReady?.();
    resolveFrontReady = null;

    // 2. Models front, tote, bunches in parallel
    await Promise.all([
      loadSheet('fa', false),
      loadSheet('fb', false),
      loadSheet('to', false),
      loadSheet('bu', false),
    ]);

    // 3. Back garments (half-size on phones, full on desktop)
    if (isPhone) {
      await Promise.all([loadSheet('ba', true), loadSheet('bb', true)]);
    } else {
      await Promise.all([
        loadSheet('ba', false),
        loadSheet('bb', false),
        loadSheet('ga', false),
        loadSheet('gb', false),
      ]);
    }

    // 4. Models back last
    await Promise.all([loadSheet('ka', false), loadSheet('kb', false)]);
  })();

  // Safety timeout: never stall entrance past 6s
  setTimeout(() => {
    resolveFrontReady?.();
    resolveFrontReady = null;
  }, 6000);

  return bootPromise;
}
