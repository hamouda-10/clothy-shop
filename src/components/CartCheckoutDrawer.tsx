import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Banknote,
  Check,
  Copy,
  CreditCard,
  Minus,
  Plus,
  Receipt,
  Smartphone,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import {
  COD_FEE,
  FREE_SHIPPING_THRESHOLD,
  GARMENT_BY_ID,
  GOVERNORATES,
  PAYMENT_METHODS,
  type PaymentMethodId,
} from '../data/catalog';
import {
  formatEGP,
  formatItemsCountArabic,
  generateFawryCode,
  generateOrderCode,
  isValidEgyptPhone,
  validatePromo,
} from '../lib/format';
import { CanvasSprite } from './CanvasSprite';

export interface CartItem {
  key: string; // `${garmentId}:${size}`
  garmentId: number;
  size: string;
  qty: number;
}

export interface CompletedOrder {
  orderCode: string;
  createdAt: string;
  customerName: string;
  phone: string;
  governorateName: string;
  address: string;
  paymentMethod: PaymentMethodId;
  paymentLabel: string;
  paymentRef?: string;
  walletNetwork?: string;
  items: Array<{
    name: string;
    size: string;
    qty: number;
    unitPrice: number;
  }>;
  subtotal: number;
  discount: number;
  shipping: number;
  codFee: number;
  total: number;
}

interface CartCheckoutDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearCart: () => void;
  orders: CompletedOrder[];
  onOrderCreated: (order: CompletedOrder) => void;
}

const WALLET_NETWORKS = [
  'فودافون كاش',
  'أورانج كاش',
  'اتصالات كاش',
  'WE Pay',
];

const PAYMENT_ICON: Record<PaymentMethodId, React.ReactNode> = {
  cod: <Banknote size={18} />,
  instapay: <Zap size={18} />,
  wallet: <Smartphone size={18} />,
  card: <CreditCard size={18} />,
  fawry: <Receipt size={18} />,
};

export const CartCheckoutDrawer: React.FC<CartCheckoutDrawerProps> = ({
  open,
  onClose,
  items,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  orders,
  onOrderCreated,
}) => {
  const [view, setView] = useState<'cart' | 'checkout' | 'success' | 'orders'>('cart');
  const [promoInput, setPromoInput] = useState('');
  const [promoRate, setPromoRate] = useState(0);
  const [promoMsg, setPromoMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Checkout form state
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [govId, setGovId] = useState('cairo');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>('cod');
  const [walletNetwork, setWalletNetwork] = useState(WALLET_NETWORKS[0]);
  const [walletPhone, setWalletPhone] = useState('');
  const [instapayRef, setInstapayRef] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [formError, setFormError] = useState('');
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [lastOrder, setLastOrder] = useState<CompletedOrder | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  useEffect(() => {
    if (open && view === 'success' && !lastOrder) {
      setView('cart');
    }
  }, [open, view, lastOrder]);

  const subtotal = items.reduce((sum, it) => {
    const g = GARMENT_BY_ID[it.garmentId];
    return sum + (g ? g.price * it.qty : 0);
  }, 0);
  const totalQty = items.reduce((sum, it) => sum + it.qty, 0);
  const discount = Math.round(subtotal * promoRate);
  const afterDiscount = Math.max(0, subtotal - discount);
  const gov = GOVERNORATES.find((g) => g.id === govId) ?? GOVERNORATES[0];
  const freeShipping = afterDiscount >= FREE_SHIPPING_THRESHOLD;
  const shippingFee = items.length === 0 ? 0 : freeShipping ? 0 : gov.shippingFee;
  const codFee =
    paymentMethod === 'cod' && !freeShipping && items.length > 0 ? COD_FEE : 0;
  const total = afterDiscount + shippingFee + codFee;
  const shippingProgress = Math.min(100, (afterDiscount / FREE_SHIPPING_THRESHOLD) * 100);
  const remainingForFree = Math.max(0, FREE_SHIPPING_THRESHOLD - afterDiscount);

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validatePromo(promoInput);
    if (res.valid) {
      setPromoRate(res.rate);
      setPromoMsg({ ok: true, text: res.message });
    } else {
      setPromoRate(0);
      setPromoMsg({ ok: false, text: res.message });
    }
  };

  const handleCopy = (val: string) => {
    navigator.clipboard?.writeText(val).catch(() => {});
    setCopiedText(val);
    setTimeout(() => setCopiedText(null), 1800);
  };

  const handleSubmitOrder = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (name.trim().length < 3) {
      setFormError('من فضلك أدخل الاسم الكامل بشكل صحيح.');
      return;
    }
    if (!isValidEgyptPhone(phone)) {
      setFormError('من فضلك أدخل رقم موبايل مصري صحيح (مثال: 01012345678).');
      return;
    }
    if (address.trim().length < 8) {
      setFormError('من فضلك أدخل عنوان التوصيل بالتفصيل.');
      return;
    }
    if (paymentMethod === 'wallet' && !isValidEgyptPhone(walletPhone || phone)) {
      setFormError('من فضلك أدخل رقم المحفظة الإلكترونية بشكل صحيح.');
      return;
    }
    if (paymentMethod === 'card') {
      const digits = cardNumber.replace(/\D/g, '');
      if (digits.length < 15 || digits.length > 16) {
        setFormError('من فضلك أدخل رقم بطاقة صحيح مكوّن من ١٦ رقماً.');
        return;
      }
      if (!/^\d{2}\/\d{2}$/.test(cardExpiry.trim())) {
        setFormError('أدخل تاريخ الانتهاء بصيغة MM/YY.');
        return;
      }
      if (!/^\d{3,4}$/.test(cardCvv.trim())) {
        setFormError('أدخل رمز الأمان (CVV) بشكل صحيح.');
        return;
      }
    }

    const methodDef = PAYMENT_METHODS.find((m) => m.id === paymentMethod)!;
    let paymentRef: string | undefined;
    if (paymentMethod === 'fawry') paymentRef = generateFawryCode();
    if (paymentMethod === 'instapay') paymentRef = instapayRef.trim() || 'loamy@instapay';
    if (paymentMethod === 'wallet') paymentRef = walletPhone.trim() || phone.trim();
    if (paymentMethod === 'card') {
      paymentRef = `•••• ${cardNumber.replace(/\D/g, '').slice(-4)}`;
    }

    const order: CompletedOrder = {
      orderCode: generateOrderCode(),
      createdAt: new Date().toLocaleDateString('ar-EG', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
      customerName: name.trim(),
      phone: phone.trim(),
      governorateName: gov.name,
      address: `${address.trim()}${notes.trim() ? ` (${notes.trim()})` : ''}`,
      paymentMethod,
      paymentLabel: methodDef.label,
      paymentRef,
      walletNetwork: paymentMethod === 'wallet' ? walletNetwork : undefined,
      items: items.map((it) => {
        const g = GARMENT_BY_ID[it.garmentId];
        return {
          name: g?.name ?? 'قطعة',
          size: it.size,
          qty: it.qty,
          unitPrice: g?.price ?? 0,
        };
      }),
      subtotal,
      discount,
      shipping: shippingFee,
      codFee,
      total,
    };

    setLastOrder(order);
    onOrderCreated(order);
    onClearCart();
    setPromoRate(0);
    setPromoInput('');
    setPromoMsg(null);
    setView('success');
  };

  if (!open) return null;

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-[1100] flex justify-start"
      role="dialog"
      aria-modal="true"
      aria-label="حقيبة التسوق وإتمام الطلب"
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#12161c]/45 transition-opacity"
      />

      {/* Slide-over drawer (enters from left edge in RTL = end side) */}
      <aside
        className="relative mr-auto w-full max-w-[490px] h-full bg-[#ece8e6] text-[#12161c] flex flex-col z-10 overflow-hidden"
        style={{ borderRight: '1px solid var(--line)' }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-6 py-4 shrink-0"
          style={{ borderBottom: '1px solid var(--line)' }}
        >
          <div className="flex items-center gap-3">
            {view === 'checkout' && (
              <button
                type="button"
                aria-label="العودة للسلة"
                onClick={() => setView('cart')}
                className="w-8 h-8 flex items-center justify-center hover:text-[#b3121d] cursor-pointer"
              >
                <ArrowRight size={18} />
              </button>
            )}
            <div>
              <h2 className="font-ruqaa font-bold text-2xl leading-none m-0">
                {view === 'cart'
                  ? 'حقيبة التسوق'
                  : view === 'checkout'
                    ? 'إتمام الطلب'
                    : view === 'orders'
                      ? 'طلباتك السابقة'
                      : 'تم تأكيد طلبك'}
              </h2>
              <div className="text-[11px] text-[#12161c]/70 mt-1">
                {view === 'cart'
                  ? formatItemsCountArabic(totalQty)
                  : view === 'checkout'
                    ? 'الدفع بالجنيه المصري · جميع الخيارات متاحة'
                    : view === 'orders'
                      ? `${orders.length} طلب محفوظ على جهازك`
                      : lastOrder?.orderCode}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {view === 'cart' && orders.length > 0 && (
              <button
                type="button"
                onClick={() => setView('orders')}
                className="text-xs font-semibold text-[#12161c]/80 hover:text-[#b3121d] underline underline-offset-4 cursor-pointer px-2"
              >
                الطلبات ({orders.length})
              </button>
            )}
            {view === 'orders' && (
              <button
                type="button"
                onClick={() => setView('cart')}
                className="text-xs font-semibold text-[#12161c]/80 hover:text-[#b3121d] underline underline-offset-4 cursor-pointer px-2"
              >
                الحقيبة
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق الحقيبة"
              className="w-9 h-9 flex items-center justify-center hover:bg-[#12161c] hover:text-white transition-colors cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {/* VIEW 1: CART */}
          {view === 'cart' && (
            <>
              {items.length === 0 ? (
                <div className="py-16 text-center">
                  <p className="font-ruqaa text-3xl text-[#12161c] mb-2">
                    الحقيبة فارغة حالياً
                  </p>
                  <p className="text-sm text-[#12161c]/70 mb-6">
                    تصفّح المخزن أو المتجر لإضافة قطع عمل الحدائق.
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="loamy-btn px-8"
                  >
                    العودة للتسوق
                  </button>
                </div>
              ) : (
                <>
                  {/* Free shipping threshold bar */}
                  <div
                    className="pb-4 mb-5"
                    style={{ borderBottom: '1px solid var(--line-soft)' }}
                  >
                    <div className="flex items-center justify-between text-xs font-medium mb-2">
                      <span>
                        {freeShipping
                          ? 'مبروك! حصلت على شحن مجاني داخل مصر.'
                          : `أضف ${formatEGP(remainingForFree)} للشحن المجاني`}
                      </span>
                      <span className="tabular-nums text-[#12161c]/65">
                        {Math.round(shippingProgress)}%
                      </span>
                    </div>
                    <div className="w-full h-1 bg-[#12161c]/15 overflow-hidden">
                      <div
                        className="h-full transition-all duration-300"
                        style={{
                          width: `${shippingProgress}%`,
                          backgroundColor: freeShipping ? '#b3121d' : '#12161c',
                        }}
                      />
                    </div>
                  </div>

                  {/* Items list */}
                  <ul className="flex flex-col gap-5 p-0 m-0 list-none">
                    {items.map((it) => {
                      const g = GARMENT_BY_ID[it.garmentId];
                      if (!g) return null;
                      return (
                        <li
                          key={it.key}
                          className="flex gap-4 pb-5"
                          style={{ borderBottom: '1px solid var(--line-soft)' }}
                        >
                          <div
                            className="w-20 h-24 shrink-0 flex items-center justify-center p-1.5"
                            style={{ backgroundColor: 'rgba(18,22,28,0.05)' }}
                          >
                            <CanvasSprite
                              spriteKey={`g-front-${g.id}`}
                              ariaLabel={g.name}
                              className="w-full h-full object-contain"
                            />
                          </div>

                          <div className="flex-1 min-w-0 flex flex-col justify-between">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="font-ruqaa font-bold text-lg leading-snug text-[#12161c]">
                                  {g.name}
                                </div>
                                <div className="text-xs text-[#12161c]/70 mt-0.5 flex items-center gap-1.5">
                                  <span>{g.colorName}</span>
                                  <span>·</span>
                                  <span>المقاس: {it.size}</span>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => onRemoveItem(it.key)}
                                aria-label={`حذف ${g.name}`}
                                className="text-[#12161c]/45 hover:text-[#b3121d] p-1 cursor-pointer"
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>

                            <div className="flex items-center justify-between mt-3">
                              <div
                                className="inline-flex items-center"
                                style={{ border: '1px solid rgba(18,22,28,0.45)', height: 30 }}
                              >
                                <button
                                  type="button"
                                  aria-label={`تقليل كمية ${g.name}`}
                                  onClick={() => onUpdateQty(it.key, -1)}
                                  className="w-7 h-full flex items-center justify-center hover:bg-[#12161c] hover:text-white transition-colors cursor-pointer"
                                >
                                  <Minus size={12} />
                                </button>
                                <span className="w-7 text-center text-xs font-bold tabular-nums">
                                  {it.qty}
                                </span>
                                <button
                                  type="button"
                                  aria-label={`زيادة كمية ${g.name}`}
                                  onClick={() => onUpdateQty(it.key, 1)}
                                  className="w-7 h-full flex items-center justify-center hover:bg-[#12161c] hover:text-white transition-colors cursor-pointer"
                                >
                                  <Plus size={12} />
                                </button>
                              </div>

                              <div className="font-bold text-sm tabular-nums">
                                {formatEGP(g.price * it.qty)}
                              </div>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>

                  {/* Promo Code */}
                  <form onSubmit={handleApplyPromo} className="mt-6 flex gap-2">
                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value)}
                      placeholder="كود الخصم (جرّب LOAMY10)"
                      className="flex-1 h-10 px-3 bg-transparent text-sm"
                      style={{ border: '1px solid rgba(18,22,28,0.45)' }}
                    />
                    <button
                      type="submit"
                      className="loamy-btn-outline px-5"
                      style={{ height: 40 }}
                    >
                      تطبيق
                    </button>
                  </form>
                  {promoMsg && (
                    <div
                      className="text-xs mt-2 font-medium"
                      style={{ color: promoMsg.ok ? '#12161c' : '#b3121d' }}
                    >
                      {promoMsg.text}
                    </div>
                  )}
                </>
              )}
            </>
          )}

          {/* VIEW 2: CHECKOUT FORM */}
          {view === 'checkout' && (
            <form id="loamy-checkout-form" onSubmit={handleSubmitOrder} className="flex flex-col gap-5">
              {/* Shipping Info */}
              <div>
                <h3 className="font-ruqaa font-bold text-xl mb-3 m-0">
                  بيانات التوصيل
                </h3>
                <div className="flex flex-col gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1" htmlFor="c-name">
                      الاسم الكامل
                    </label>
                    <input
                      id="c-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="أحمد محمود"
                      className="w-full h-10 px-3 bg-transparent text-sm"
                      style={{ border: '1px solid rgba(18,22,28,0.45)' }}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1" htmlFor="c-phone">
                        رقم الموبايل المصري
                      </label>
                      <input
                        id="c-phone"
                        type="tel"
                        dir="ltr"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="01012345678"
                        className="w-full h-10 px-3 bg-transparent text-sm text-right"
                        style={{ border: '1px solid rgba(18,22,28,0.45)' }}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1" htmlFor="c-gov">
                        المحافظة
                      </label>
                      <select
                        id="c-gov"
                        value={govId}
                        onChange={(e) => setGovId(e.target.value)}
                        className="w-full h-10 px-3 bg-[#ece8e6] text-sm cursor-pointer"
                        style={{ border: '1px solid rgba(18,22,28,0.45)' }}
                      >
                        {GOVERNORATES.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.name} ({freeShipping ? 'مجاني' : formatEGP(g.shippingFee)})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1" htmlFor="c-addr">
                      العنوان بالتفصيل
                    </label>
                    <input
                      id="c-addr"
                      type="text"
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="المنطقة، الشارع، رقم العمارة والشقة"
                      className="w-full h-10 px-3 bg-transparent text-sm"
                      style={{ border: '1px solid rgba(18,22,28,0.45)' }}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1" htmlFor="c-notes">
                      ملاحظات التوصيل (اختياري)
                    </label>
                    <input
                      id="c-notes"
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="مثال: التواصل قبل الوصول بساعة"
                      className="w-full h-10 px-3 bg-transparent text-sm"
                      style={{ border: '1px solid rgba(18,22,28,0.35)' }}
                    />
                  </div>
                </div>
              </div>

              {/* Payment Methods (Local Egyptian Currencies & Options) */}
              <div className="pt-4" style={{ borderTop: '1px solid var(--line)' }}>
                <h3 className="font-ruqaa font-bold text-xl mb-1 m-0">
                  اختر طريقة الدفع
                </h3>
                <p className="text-xs text-[#12161c]/70 mb-3">
                  جميع المدفوعات تتم بالجنيه المصري (EGP) · التوصيل خلال {gov.eta}
                </p>

                <div className="flex flex-col gap-2">
                  {PAYMENT_METHODS.map((pm) => {
                    const active = paymentMethod === pm.id;
                    return (
                      <div
                        key={pm.id}
                        style={{
                          border: active
                            ? '1.5px solid #12161c'
                            : '1px solid rgba(18,22,28,0.28)',
                          backgroundColor: active ? 'rgba(18,22,28,0.04)' : 'transparent',
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => setPaymentMethod(pm.id)}
                          className="w-full p-3 flex items-start gap-3 text-right cursor-pointer bg-transparent border-0"
                        >
                          <span className="mt-0.5 text-[#12161c] shrink-0">
                            {PAYMENT_ICON[pm.id]}
                          </span>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-sm text-[#12161c]">
                                {pm.label}
                              </span>
                              {pm.id === 'cod' && (
                                <span className="text-[11px] text-[#12161c]/70 tabular-nums">
                                  {freeShipping ? 'مجاناً' : `+${formatEGP(COD_FEE)}`}
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-[#12161c]/70 mt-0.5">
                              {pm.shortDesc}
                            </div>
                          </div>
                        </button>

                        {/* Contextual Payment Details */}
                        {active && pm.id === 'instapay' && (
                          <div
                            className="px-3 pb-3 pt-2 text-xs flex flex-col gap-2"
                            style={{ borderTop: '1px solid rgba(18,22,28,0.12)' }}
                          >
                            <div className="flex items-center justify-between bg-[#ece8e6] p-2.5" style={{ border: '1px solid rgba(18,22,28,0.2)' }}>
                              <span dir="ltr" className="font-bold tracking-wide">
                                loamy@instapay
                              </span>
                              <button
                                type="button"
                                onClick={() => handleCopy('loamy@instapay')}
                                className="inline-flex items-center gap-1 text-[#b3121d] font-semibold cursor-pointer"
                              >
                                {copiedText === 'loamy@instapay' ? (
                                  <>
                                    <Check size={13} /> تم النسخ
                                  </>
                                ) : (
                                  <>
                                    <Copy size={13} /> نسخ الحساب
                                  </>
                                )}
                              </button>
                            </div>
                            <input
                              type="text"
                              value={instapayRef}
                              onChange={(e) => setInstapayRef(e.target.value)}
                              placeholder="اسم حسابك على إنستاباي أو رقم المرجع (اختياري)"
                              className="w-full h-9 px-2.5 bg-transparent text-xs"
                              style={{ border: '1px solid rgba(18,22,28,0.35)' }}
                            />
                          </div>
                        )}

                        {active && pm.id === 'wallet' && (
                          <div
                            className="px-3 pb-3 pt-2 text-xs flex flex-col gap-2"
                            style={{ borderTop: '1px solid rgba(18,22,28,0.12)' }}
                          >
                            <div className="flex flex-wrap gap-1.5">
                              {WALLET_NETWORKS.map((net) => (
                                <button
                                  key={net}
                                  type="button"
                                  onClick={() => setWalletNetwork(net)}
                                  className="px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                                  style={{
                                    border: '1px solid rgba(18,22,28,0.5)',
                                    backgroundColor:
                                      walletNetwork === net ? '#12161c' : 'transparent',
                                    color: walletNetwork === net ? '#ffffff' : '#12161c',
                                  }}
                                >
                                  {net}
                                </button>
                              ))}
                            </div>
                            <input
                              type="tel"
                              dir="ltr"
                              value={walletPhone}
                              onChange={(e) => setWalletPhone(e.target.value)}
                              placeholder="رقم المحفظة (مثال: 01012345678)"
                              className="w-full h-9 px-2.5 bg-transparent text-xs text-right"
                              style={{ border: '1px solid rgba(18,22,28,0.35)' }}
                            />
                          </div>
                        )}

                        {active && pm.id === 'card' && (
                          <div
                            className="px-3 pb-3 pt-2 text-xs flex flex-col gap-2"
                            style={{ borderTop: '1px solid rgba(18,22,28,0.12)' }}
                          >
                            <input
                              type="text"
                              dir="ltr"
                              inputMode="numeric"
                              maxLength={19}
                              value={cardNumber}
                              onChange={(e) => {
                                const d = e.target.value.replace(/\D/g, '').slice(0, 16);
                                setCardNumber(d.replace(/(\d{4})(?=\d)/g, '$1 '));
                              }}
                              placeholder="0000 0000 0000 0000"
                              className="w-full h-9 px-2.5 bg-transparent text-xs text-right tabular-nums"
                              style={{ border: '1px solid rgba(18,22,28,0.35)' }}
                            />
                            <div className="grid grid-cols-2 gap-2">
                              <input
                                type="text"
                                dir="ltr"
                                maxLength={5}
                                value={cardExpiry}
                                onChange={(e) => {
                                  const d = e.target.value.replace(/\D/g, '').slice(0, 4);
                                  setCardExpiry(d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d);
                                }}
                                placeholder="MM/YY"
                                className="w-full h-9 px-2.5 bg-transparent text-xs text-center tabular-nums"
                                style={{ border: '1px solid rgba(18,22,28,0.35)' }}
                              />
                              <input
                                type="password"
                                dir="ltr"
                                inputMode="numeric"
                                maxLength={4}
                                value={cardCvv}
                                onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                                placeholder="CVV"
                                className="w-full h-9 px-2.5 bg-transparent text-xs text-center tabular-nums"
                                style={{ border: '1px solid rgba(18,22,28,0.35)' }}
                              />
                            </div>
                          </div>
                        )}

                        {active && pm.id === 'fawry' && (
                          <div
                            className="px-3 pb-3 pt-2 text-xs text-[#12161c]/80"
                            style={{ borderTop: '1px solid rgba(18,22,28,0.12)' }}
                          >
                            سيتم إصدار كود دفع فوري مرجعي مكوّن من ١٠ أرقام فور تأكيد الطلب، صالح للسداد خلال ٢٤ ساعة في أي ماكينة أو فرع فوري.
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {formError && (
                <div className="text-xs font-semibold text-[#b3121d] p-3" style={{ border: '1px solid #b3121d' }}>
                  {formError}
                </div>
              )}
            </form>
          )}

          {/* VIEW 3: SUCCESS RECEIPT */}
          {view === 'success' && lastOrder && (
            <div className="py-4 flex flex-col gap-5">
              <div className="pb-5" style={{ borderBottom: '1px solid var(--line)' }}>
                <div className="inline-flex items-center justify-center w-11 h-11 bg-[#b3121d] text-white mb-4">
                  <Check size={24} />
                </div>
                <h3 className="font-ruqaa font-bold text-3xl text-[#12161c] m-0">
                  شكراً لتسوقك من لومي
                </h3>
                <p className="text-sm text-[#12161c]/75 mt-2 mb-0 leading-relaxed">
                  تم استلام طلبك رقم <strong className="tabular-nums">{lastOrder.orderCode}</strong> بنجاح وجاري تجهيزه للشحن إلى {lastOrder.governorateName}.
                </p>
              </div>

              {lastOrder.paymentMethod === 'fawry' && lastOrder.paymentRef && (
                <div className="p-4" style={{ border: '1.5px solid #b3121d' }}>
                  <div className="text-xs font-semibold text-[#b3121d] mb-1">
                    كود الدفع عبر فوري (صالح ٢٤ ساعة)
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span dir="ltr" className="font-bold text-2xl tabular-nums tracking-wider">
                      {lastOrder.paymentRef}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(lastOrder.paymentRef!)}
                      className="text-xs font-semibold underline cursor-pointer"
                    >
                      {copiedText === lastOrder.paymentRef ? 'تم النسخ ✓' : 'نسخ الكود'}
                    </button>
                  </div>
                </div>
              )}

              <div className="text-xs flex flex-col gap-2 pb-4" style={{ borderBottom: '1px solid var(--line-soft)' }}>
                <div className="flex justify-between">
                  <span className="text-[#12161c]/65">الاسم</span>
                  <span className="font-semibold">{lastOrder.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#12161c]/65">الموبايل</span>
                  <span className="font-semibold tabular-nums" dir="ltr">{lastOrder.phone}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#12161c]/65">طريقة الدفع</span>
                  <span className="font-semibold">
                    {lastOrder.paymentLabel}
                    {lastOrder.walletNetwork ? ` (${lastOrder.walletNetwork})` : ''}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#12161c]/65 shrink-0">العنوان</span>
                  <span className="font-semibold text-left">{lastOrder.address}</span>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                {lastOrder.items.map((it, idx) => (
                  <div key={idx} className="flex justify-between text-xs">
                    <span>
                      {it.name} ({it.size}) × {it.qty}
                    </span>
                    <span className="tabular-nums font-semibold">
                      {formatEGP(it.unitPrice * it.qty)}
                    </span>
                  </div>
                ))}
                <div
                  className="flex justify-between font-bold text-base pt-3 mt-2"
                  style={{ borderTop: '1px solid var(--line)' }}
                >
                  <span>الإجمالي النهائي</span>
                  <span className="tabular-nums">{formatEGP(lastOrder.total)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setView('cart');
                  onClose();
                }}
                className="loamy-btn w-full mt-2"
              >
                العودة إلى المتجر
              </button>
            </div>
          )}

          {/* VIEW 4: SAVED ORDER HISTORY */}
          {view === 'orders' && (
            <div className="flex flex-col gap-4">
              {orders.map((ord) => (
                <div
                  key={ord.orderCode}
                  className="p-4 flex flex-col gap-2"
                  style={{ border: '1px solid var(--line-soft)' }}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm tabular-nums">{ord.orderCode}</span>
                    <span className="text-xs text-[#12161c]/65">{ord.createdAt}</span>
                  </div>
                  <div className="text-xs text-[#12161c]/80">
                    {ord.governorateName} · {ord.paymentLabel}
                  </div>
                  <div className="text-xs text-[#12161c]/70">
                    {ord.items.map((i) => `${i.name} ×${i.qty}`).join('، ')}
                  </div>
                  <div className="flex items-center justify-between pt-2 mt-1" style={{ borderTop: '1px solid var(--line-soft)' }}>
                    <span className="text-xs font-semibold text-[#b3121d]">قيد التجهيز</span>
                    <span className="font-bold text-sm tabular-nums">{formatEGP(ord.total)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sticky Summary Footer (Cart & Checkout) */}
        {(view === 'cart' || view === 'checkout') && items.length > 0 && (
          <div
            className="px-6 py-4 bg-[#ece8e6] shrink-0"
            style={{ borderTop: '1px solid var(--line)' }}
          >
            <div className="flex flex-col gap-1.5 text-xs mb-3">
              <div className="flex justify-between">
                <span className="text-[#12161c]/75">المجموع الفرعي</span>
                <span className="tabular-nums font-semibold">{formatEGP(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-[#b3121d]">
                  <span>الخصم</span>
                  <span className="tabular-nums font-semibold">-{formatEGP(discount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#12161c]/75">الشحن ({gov.name})</span>
                <span className="tabular-nums font-semibold">
                  {freeShipping ? 'مجاني' : formatEGP(shippingFee)}
                </span>
              </div>
              {codFee > 0 && view === 'checkout' && (
                <div className="flex justify-between">
                  <span className="text-[#12161c]/75">رسوم الدفع عند الاستلام</span>
                  <span className="tabular-nums font-semibold">{formatEGP(codFee)}</span>
                </div>
              )}
              <div
                className="flex justify-between items-baseline text-base font-bold pt-2 mt-1"
                style={{ borderTop: '1px solid var(--line-soft)' }}
              >
                <span>الإجمالي</span>
                <span className="tabular-nums">{formatEGP(view === 'cart' ? afterDiscount + shippingFee : total)}</span>
              </div>
            </div>

            {view === 'cart' ? (
              <button
                type="button"
                onClick={() => setView('checkout')}
                className="loamy-btn w-full"
              >
                متابعة لإتمام الطلب والدفع
              </button>
            ) : (
              <button
                type="submit"
                form="loamy-checkout-form"
                className="loamy-btn w-full is-adding"
              >
                تأكيد الطلب · {formatEGP(total)}
              </button>
            )}
          </div>
        )}
      </aside>
    </div>
  );
};
