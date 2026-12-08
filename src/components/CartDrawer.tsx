import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bike,
  Check,
  ChefHat,
  Copy,
  ExternalLink,
  Minus,
  Plus,
  Receipt,
  ShoppingBag,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { STATUS_LABELS, useRestaurant } from '../store/RestaurantContext';
import { Order, PaymentMethod } from '../types';
import { DishImage } from './DishImage';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  initialTab?: 'cart' | 'tab';
}

function buildWhatsAppMessage(order: Order, yapeNumber: string, branchName: string): string {
  const itemsText = order.items
    .map(
      (i) =>
        `• ${i.quantity}x ${i.name}${i.spiciness ? ` (${i.spiciness})` : ''}${
          i.notes ? ` [${i.notes}]` : ''
        } — S/ ${(i.price * i.quantity).toFixed(2)}`
    )
    .join('\n');

  const lines = [
    `Hola *Cevichería El Trucha* 🐟🍋`,
    `🏪 *Local:* ${branchName}`,
    `Quiero confirmar mi pedido *Delivery #${order.code}*:`,
    '',
    itemsText,
    '',
    `Subtotal: S/ ${order.subtotal.toFixed(2)}`,
    `Delivery: ${order.deliveryFee === 0 ? 'GRATIS' : `S/ ${order.deliveryFee.toFixed(2)}`}`,
    `*TOTAL: S/ ${order.total.toFixed(2)}*`,
    '',
    `👤 *Cliente:* ${order.customer?.name || ''}`,
    `📞 *Teléfono:* ${order.customer?.phone || ''}`,
    `📍 *Dirección:* ${order.customer?.address || ''}`,
    order.customer?.reference ? `🏠 *Referencia:* ${order.customer.reference}` : '',
    `💳 *Pago:* ${
      order.paymentMethod === 'yape'
        ? `Yape al ${yapeNumber}${
            order.customer?.yapeOperationCode
              ? ` (Cód. Op: ${order.customer.yapeOperationCode})`
              : ' (adjunto captura)'
          }`
        : 'Efectivo contraentrega'
    }`,
  ].filter(Boolean);

  return lines.join('\n');
}

export const CartDrawer: React.FC<CartDrawerProps> = ({ open, onClose, initialTab = 'cart' }) => {
  const {
    activeBranch,
    session,
    cart,
    cartSubtotal,
    updateCartQty,
    removeFromCart,
    placeDeliveryOrder,
    placeTableOrder,
    requestTableBill,
    getTableOpenOrders,
    getTableOpenTotal,
    tables,
    orders,
  } = useRestaurant();

  const [drawerTab, setDrawerTab] = useState<'cart' | 'tab'>(initialTab);

  useEffect(() => {
    if (open) {
      setDrawerTab(initialTab);
    }
  }, [open, initialTab]);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [reference, setReference] = useState('');
  const [yapeCode, setYapeCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('yape');
  const [guestName, setGuestName] = useState('');
  const [copiedYape, setCopiedYape] = useState(false);
  const [copiedWsp, setCopiedWsp] = useState(false);
  const [formError, setFormError] = useState('');
  const [confirmedOrderId, setConfirmedOrderId] = useState<string | null>(null);

  const isDelivery = session.mode === 'delivery';
  const deliveryFee =
    isDelivery && cartSubtotal > 0 && cartSubtotal < activeBranch.freeDeliveryThreshold
      ? activeBranch.deliveryFee
      : 0;
  const grandTotal = cartSubtotal + deliveryFee;

  const tableOpenOrders = useMemo(
    () => (isDelivery ? [] : getTableOpenOrders(session.tableNumber)),
    [getTableOpenOrders, isDelivery, session.tableNumber]
  );
  const tableOpenTotal = useMemo(
    () => (isDelivery ? 0 : getTableOpenTotal(session.tableNumber)),
    [getTableOpenTotal, isDelivery, session.tableNumber]
  );
  const currentTableState = tables.find((t) => t.tableNumber === session.tableNumber);

  const confirmedOrder = useMemo(
    () => (confirmedOrderId ? orders.find((o) => o.id === confirmedOrderId) || null : null),
    [confirmedOrderId, orders]
  );

  const handleCopyYape = async () => {
    const cleanNum = activeBranch.yapeNumber.replace(/\s+/g, '');
    try {
      await navigator.clipboard.writeText(cleanNum);
    } catch {
      // ignore clipboard restriction
    }
    setCopiedYape(true);
    window.setTimeout(() => setCopiedYape(false), 2200);
  };

  const handleCopyWhatsAppText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // ignore
    }
    setCopiedWsp(true);
    window.setTimeout(() => setCopiedWsp(false), 2200);
  };

  const handleSubmitDelivery = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !address.trim()) {
      setFormError('Completa tu nombre, teléfono y dirección en Huancayo.');
      return;
    }
    setFormError('');
    const created = placeDeliveryOrder(
      {
        name: name.trim(),
        phone: phone.trim(),
        address: address.trim(),
        reference: reference.trim() || undefined,
        yapeOperationCode: yapeCode.trim() || undefined,
      },
      paymentMethod
    );
    if (created) {
      setConfirmedOrderId(created.id);
    }
  };

  const handleSubmitTableOrder = () => {
    const created = placeTableOrder(session.tableNumber, guestName);
    if (created) {
      setConfirmedOrderId(created.id);
      setDrawerTab('tab');
    }
  };

  const wspMessage = confirmedOrder
    ? buildWhatsAppMessage(confirmedOrder, activeBranch.yapeNumber, activeBranch.name)
    : '';
  const wspUrl = confirmedOrder
    ? `https://wa.me/${activeBranch.whatsappPhone.replace(/\D/g, '')}?text=${encodeURIComponent(
        wspMessage
      )}`
    : '#';

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#062129]/50 backdrop-blur-xs"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl flex flex-col border-l border-[#0B252E]/10"
          >
            {/* Header */}
            <div className="p-5 border-b border-[#0B252E]/10 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#0B8E9A]">
                  {isDelivery
                    ? `Delivery · ${activeBranch.name}`
                    : `${activeBranch.shortName} · Mesa ${session.tableNumber}`}
                </p>
                <h2 className="font-display text-xl font-bold text-[#0B252E] truncate">
                  {confirmedOrder && isDelivery ? `Pedido #${confirmedOrder.code}` : 'Tu Canasta'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setConfirmedOrderId(null);
                  onClose();
                }}
                aria-label="Cerrar canasta"
                className="min-h-[42px] min-w-[42px] rounded-xl flex items-center justify-center text-[#0B252E]/60 hover:bg-[#0B252E]/5 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Table mode sub-tabs: Nueva Ronda vs Cuenta Abierta */}
            {!isDelivery && (
              <div className="px-5 pt-4">
                <div className="grid grid-cols-2 gap-1 p-1 bg-[#F2F7F8] rounded-xl">
                  <button
                    type="button"
                    onClick={() => setDrawerTab('cart')}
                    className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      drawerTab === 'cart'
                        ? 'bg-white text-[#0B252E] shadow-xs'
                        : 'text-[#0B252E]/65 hover:text-[#0B252E]'
                    }`}
                  >
                    Por enviar ({cart.reduce((s, i) => s + i.quantity, 0)})
                  </button>
                  <button
                    type="button"
                    onClick={() => setDrawerTab('tab')}
                    className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      drawerTab === 'tab'
                        ? 'bg-white text-[#0B252E] shadow-xs'
                        : 'text-[#0B252E]/65 hover:text-[#0B252E]'
                    }`}
                  >
                    Cuenta Mesa {session.tableNumber} (S/ {tableOpenTotal.toFixed(0)})
                  </button>
                </div>
              </div>
            )}

            {/* Main Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* DELIVERY POST-ORDER CONFIRMATION & WHATSAPP */}
              {isDelivery && confirmedOrder ? (
                <div className="space-y-5">
                  <div className="rounded-2xl bg-[#E3F6F8] p-5 border border-[#0B8E9A]/20">
                    <p className="text-xs font-semibold text-[#0B8E9A]">
                      Pedido registrado en cocina
                    </p>
                    <h3 className="font-display text-2xl font-bold text-[#0B252E] mt-1">
                      #{confirmedOrder.code} · {STATUS_LABELS[confirmedOrder.status]}
                    </h3>
                    <p className="text-xs text-[#0B252E]/75 mt-2 leading-relaxed">
                      Tu pedido ya apareció en la pantalla de cocina. Toca el botón de WhatsApp para
                      enviar tu comprobante de Yape y confirmar la salida del repartidor.
                    </p>
                  </div>

                  {/* Live progress steps */}
                  <div className="space-y-2.5">
                    <p className="text-xs font-semibold text-[#0B252E]/70">
                      Seguimiento en vivo del pedido
                    </p>
                    {(['pending', 'preparing', 'ready', 'on_the_way', 'paid'] as const).map(
                      (step, idx) => {
                        const orderSteps = ['pending', 'preparing', 'ready', 'on_the_way', 'delivered', 'paid'];
                        const currentIdx = orderSteps.indexOf(confirmedOrder.status);
                        const stepIdx = orderSteps.indexOf(step);
                        const done = currentIdx >= stepIdx;
                        return (
                          <div
                            key={step}
                            className={`flex items-center gap-3 p-3 rounded-xl border ${
                              done
                                ? 'bg-white border-[#0B8E9A]/30 text-[#0B252E]'
                                : 'bg-[#F6FAFB] border-transparent text-[#0B252E]/45'
                            }`}
                          >
                            <div
                              className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-mono font-bold ${
                                done ? 'bg-[#0B8E9A] text-white' : 'bg-[#0B252E]/10 text-[#0B252E]/45'
                              }`}
                            >
                              {done ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                            </div>
                            <span className="text-xs font-semibold">{STATUS_LABELS[step]}</span>
                          </div>
                        );
                      }
                    )}
                  </div>

                  {/* WhatsApp Action Links (no window.open — direct anchor for iframe safety) */}
                  <div className="space-y-2.5">
                    <a
                      href={wspUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full min-h-[50px] px-4 rounded-xl bg-[#25D366] hover:bg-[#1EBE5A] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#25D366]/20 transition-colors"
                    >
                      <span>Enviar pedido al WhatsApp de El Trucha</span>
                      <ExternalLink className="w-4 h-4" />
                    </a>

                    <button
                      type="button"
                      onClick={() => handleCopyWhatsAppText(wspMessage)}
                      className="w-full min-h-[44px] px-4 rounded-xl border border-[#0B252E]/15 bg-white hover:bg-[#F6FAFB] text-[#0B252E] font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {copiedWsp ? <Check className="w-4 h-4 text-[#5C9E00]" /> : <Copy className="w-4 h-4" />}
                      <span>{copiedWsp ? 'Resumen copiado al portapapeles' : 'Copiar resumen de WhatsApp'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setConfirmedOrderId(null);
                        onClose();
                      }}
                      className="w-full min-h-[44px] text-xs font-semibold text-[#0B8E9A] hover:underline cursor-pointer"
                    >
                      Hacer otro pedido
                    </button>
                  </div>
                </div>
              ) : !isDelivery && drawerTab === 'tab' ? (
                /* TABLE OPEN TAB VIEW */
                <div className="space-y-4">
                  {tableOpenOrders.length === 0 ? (
                    <div className="rounded-2xl bg-[#F6FAFB] p-8 text-center">
                      <UtensilsCrossed className="w-8 h-8 text-[#0B8E9A] mx-auto mb-2" />
                      <p className="text-sm font-semibold text-[#0B252E]">
                        Mesa {session.tableNumber} aún no tiene pedidos en cocina
                      </p>
                      <p className="text-xs text-[#0B252E]/65 mt-1">
                        Agrega platos de la carta y envíalos directo a cocina. Podrás pedir más
                        rondas cuando desees.
                      </p>
                    </div>
                  ) : (
                    <>
                      {tableOpenOrders.map((ord) => (
                        <div
                          key={ord.id}
                          className="rounded-2xl border border-[#0B252E]/10 bg-white p-4 space-y-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-bold text-[#0B252E]">
                              Ronda #{ord.roundNumber || 1} ·{' '}
                              <span className="font-mono text-[#0B8E9A]">#{ord.code}</span>
                            </p>
                            <span className="text-xs font-semibold text-[#E85231]">
                              {STATUS_LABELS[ord.status]}
                            </span>
                          </div>
                          <ul className="space-y-1.5 text-xs text-[#0B252E]/80">
                            {ord.items.map((it, i) => (
                              <li key={i} className="flex items-start justify-between gap-2">
                                <span>
                                  <strong className="font-mono">{it.quantity}x</strong> {it.name}
                                  {it.spiciness ? ` · ${it.spiciness}` : ''}
                                </span>
                                <span className="font-mono tabular-nums whitespace-nowrap">
                                  S/ {(it.price * it.quantity).toFixed(2)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}

                      <div className="rounded-2xl bg-[#0B252E] text-white p-5 space-y-4">
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-white/75">Total acumulado Mesa {session.tableNumber}</span>
                          <span className="font-mono text-2xl font-bold text-[#FDE047] tabular-nums">
                            S/ {tableOpenTotal.toFixed(2)}
                          </span>
                        </div>
                        <p className="text-xs text-white/75 leading-relaxed">
                          ¿Deseas pedir más platos o bebidas? Cierra esta ventana y agrégalos a tu
                          cuenta. Cuando termines, solicita el cobro al mozo.
                        </p>
                        <button
                          type="button"
                          disabled={currentTableState?.billRequested}
                          onClick={() => requestTableBill(session.tableNumber)}
                          className={`w-full min-h-[48px] rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-colors ${
                            currentTableState?.billRequested
                              ? 'bg-white/15 text-white/80 cursor-default'
                              : 'bg-[#E85231] hover:bg-[#D93E1E] text-white cursor-pointer'
                          }`}
                        >
                          <Receipt className="w-4 h-4" />
                          <span>
                            {currentTableState?.billRequested
                              ? 'Cuenta solicitada · El mozo está en camino'
                              : 'Solicitar la cuenta al mozo'}
                          </span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ) : cart.length === 0 ? (
                /* EMPTY CART STATE */
                <div className="rounded-2xl bg-[#F6FAFB] p-10 text-center">
                  <ShoppingBag className="w-10 h-10 text-[#0B8E9A] mx-auto mb-3" />
                  <p className="font-display text-lg font-bold text-[#0B252E]">
                    Tu canasta está vacía
                  </p>
                  <p className="text-xs text-[#0B252E]/65 mt-1 leading-relaxed">
                    Explora nuestros ceviches de trucha, tríos marinos, chicharrones y bebidas
                    heladas.
                  </p>
                </div>
              ) : (
                /* CART ITEMS + CHECKOUT FORM */
                <>
                  <div className="divide-y divide-[#0B252E]/8">
                    {cart.map((item) => (
                      <div key={item.cartKey} className="py-3.5 first:pt-0 flex items-start gap-3">
                        <DishImage
                          src={item.image}
                          alt={item.name}
                          className="w-16 h-16 rounded-xl object-cover shrink-0 bg-[#E3F6F8]"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-bold text-[#0B252E] leading-snug">
                              {item.name}
                            </p>
                            <button
                              type="button"
                              onClick={() => removeFromCart(item.cartKey)}
                              aria-label={`Quitar ${item.name}`}
                              className="text-[#0B252E]/40 hover:text-[#D93E1E] p-1 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          {(item.spiciness || item.notes) && (
                            <p className="text-[11px] text-[#0B252E]/60 mt-0.5">
                              {[item.spiciness, item.notes].filter(Boolean).join(' · ')}
                            </p>
                          )}
                          <div className="mt-2 flex items-center justify-between">
                            <div className="inline-flex items-center rounded-lg border border-[#0B252E]/12 bg-[#F6FAFB]">
                              <button
                                type="button"
                                onClick={() => updateCartQty(item.cartKey, -1)}
                                aria-label="Restar"
                                className="min-h-[34px] min-w-[34px] flex items-center justify-center text-[#0B252E] cursor-pointer"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="w-7 text-center font-mono text-xs font-bold tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateCartQty(item.cartKey, 1)}
                                aria-label="Sumar"
                                className="min-h-[34px] min-w-[34px] flex items-center justify-center text-[#0B252E] cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <span className="font-mono text-sm font-bold text-[#0B252E] tabular-nums">
                              S/ {(item.price * item.quantity).toFixed(2)}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Summary totals */}
                  <div className="rounded-2xl bg-[#F6FAFB] p-4 space-y-2 text-sm border border-[#0B252E]/8">
                    <div className="flex justify-between text-[#0B252E]/75">
                      <span>Subtotal</span>
                      <span className="font-mono tabular-nums">S/ {cartSubtotal.toFixed(2)}</span>
                    </div>
                    {isDelivery && (
                      <div className="flex justify-between text-[#0B252E]/75">
                        <span>Delivery Huancayo</span>
                        <span className="font-mono tabular-nums">
                          {deliveryFee === 0 ? 'GRATIS' : `S/ ${deliveryFee.toFixed(2)}`}
                        </span>
                      </div>
                    )}
                    <div className="pt-2 border-t border-[#0B252E]/10 flex justify-between font-bold text-base text-[#0B252E]">
                      <span>Total a pagar</span>
                      <span className="font-mono tabular-nums text-[#0B8E9A]">
                        S/ {grandTotal.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  {/* DELIVERY FORM + YAPE */}
                  {isDelivery ? (
                    <form id="delivery-checkout-form" onSubmit={handleSubmitDelivery} className="space-y-4">
                      <div>
                        <p className="text-xs font-bold text-[#0B252E] mb-2.5 flex items-center gap-1.5">
                          <Bike className="w-4 h-4 text-[#0B8E9A]" />
                          Datos de entrega en Huancayo
                        </p>
                        <div className="space-y-2.5">
                          <input
                            type="text"
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Tu nombre completo *"
                            className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#0B252E]/15 text-sm focus:outline-none focus:border-[#0B8E9A]"
                          />
                          <input
                            type="tel"
                            required
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="Teléfono / WhatsApp (ej. 964 123 456) *"
                            className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#0B252E]/15 text-sm focus:outline-none focus:border-[#0B8E9A]"
                          />
                          <input
                            type="text"
                            required
                            value={address}
                            onChange={(e) => setAddress(e.target.value)}
                            placeholder="Dirección exacta (Av./Jr., número, distrito) *"
                            className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#0B252E]/15 text-sm focus:outline-none focus:border-[#0B8E9A]"
                          />
                          <input
                            type="text"
                            value={reference}
                            onChange={(e) => setReference(e.target.value)}
                            placeholder="Referencia (opcional, ej. frente al parque)"
                            className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#0B252E]/15 text-sm focus:outline-none focus:border-[#0B8E9A]"
                          />
                        </div>
                      </div>

                      {/* Payment method selector */}
                      <div>
                        <p className="text-xs font-bold text-[#0B252E] mb-2">Método de pago</p>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setPaymentMethod('yape')}
                            className={`min-h-[44px] rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                              paymentMethod === 'yape'
                                ? 'bg-[#742384] text-white border-[#742384]'
                                : 'bg-white text-[#0B252E] border-[#0B252E]/15'
                            }`}
                          >
                            Pagar con Yape
                          </button>
                          <button
                            type="button"
                            onClick={() => setPaymentMethod('efectivo')}
                            className={`min-h-[44px] rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                              paymentMethod === 'efectivo'
                                ? 'bg-[#0B252E] text-white border-[#0B252E]'
                                : 'bg-white text-[#0B252E] border-[#0B252E]/15'
                            }`}
                          >
                            Efectivo contraentrega
                          </button>
                        </div>
                      </div>

                      {/* YAPE COPY CARD */}
                      {paymentMethod === 'yape' && (
                        <div className="rounded-2xl bg-[#742384] text-white p-4 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <p className="text-[11px] text-white/80 font-medium">
                                Yapea a {activeBranch.yapeHolder}
                              </p>
                              <p className="font-mono text-xl font-bold tracking-wide mt-0.5 tabular-nums">
                                {activeBranch.yapeNumber}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={handleCopyYape}
                              className="min-h-[40px] px-3.5 rounded-xl bg-white text-[#742384] font-bold text-xs inline-flex items-center gap-1.5 hover:bg-white/90 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                            >
                              {copiedYape ? (
                                <>
                                  <Check className="w-4 h-4" />
                                  ¡Copiado!
                                </>
                              ) : (
                                <>
                                  <Copy className="w-4 h-4" />
                                  Copiar número
                                </>
                              )}
                            </button>
                          </div>
                          <input
                            type="text"
                            value={yapeCode}
                            onChange={(e) => setYapeCode(e.target.value)}
                            placeholder="N° de operación Yape (opcional, o envía captura por WSP)"
                            className="w-full min-h-[40px] px-3 rounded-xl bg-white/15 border border-white/25 text-xs text-white placeholder:text-white/65 focus:outline-none focus:bg-white/20"
                          />
                        </div>
                      )}

                      {formError && (
                        <p className="text-xs font-semibold text-[#D93E1E]">{formError}</p>
                      )}
                    </form>
                  ) : (
                    /* TABLE DIRECT-TO-KITCHEN SUBMIT FORM */
                    <div className="space-y-3">
                      <div className="rounded-2xl bg-[#E3F6F8] p-4 border border-[#0B8E9A]/20">
                        <p className="text-xs font-bold text-[#0B252E] flex items-center gap-1.5">
                          <ChefHat className="w-4 h-4 text-[#0B8E9A]" />
                          Directo a Cocina · Mesa {session.tableNumber}
                        </p>
                        <p className="text-xs text-[#0B252E]/75 mt-1 leading-relaxed">
                          Tu pedido entra en vivo a la cocina. No pagas ahora: puedes seguir
                          pidiendo más platos y el mozo cobra toda tu cuenta al final.
                        </p>
                      </div>
                      <input
                        type="text"
                        value={guestName}
                        onChange={(e) => setGuestName(e.target.value)}
                        placeholder="Tu nombre o referencia de mesa (opcional)"
                        className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#0B252E]/15 text-sm focus:outline-none focus:border-[#0B8E9A]"
                      />
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Sticky Bottom CTA */}
            {!confirmedOrder && cart.length > 0 && (isDelivery || drawerTab === 'cart') && (
              <div className="p-4 border-t border-[#0B252E]/10 bg-white pb-safe">
                {isDelivery ? (
                  <button
                    type="submit"
                    form="delivery-checkout-form"
                    className="w-full min-h-[50px] rounded-xl bg-[#E85231] hover:bg-[#D93E1E] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#E85231]/20 transition-colors cursor-pointer"
                  >
                    <span>Confirmar Pedido · S/ {grandTotal.toFixed(2)}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSubmitTableOrder}
                    className="w-full min-h-[50px] rounded-xl bg-[#0B8E9A] hover:bg-[#087680] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#0B8E9A]/20 transition-colors cursor-pointer"
                  >
                    <ChefHat className="w-4 h-4" />
                    <span>Enviar a Cocina · Mesa {session.tableNumber}</span>
                  </button>
                )}
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
