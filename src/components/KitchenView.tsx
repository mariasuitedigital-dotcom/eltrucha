import React, { useEffect, useMemo, useState } from 'react';
import {
  Bike,
  CheckCircle2,
  ChefHat,
  Clock,
  Flame,
  PlusCircle,
  UtensilsCrossed,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { STATUS_LABELS, useRestaurant } from '../store/RestaurantContext';
import { Order } from '../types';

function formatElapsed(iso: string, nowMs: number) {
  const sec = Math.max(0, Math.floor((nowMs - new Date(iso).getTime()) / 1000));
  const mins = Math.floor(sec / 60);
  const remSec = sec % 60;
  return `${String(mins).padStart(2, '0')}:${String(remSec).padStart(2, '0')}`;
}

export const KitchenView: React.FC = () => {
  const {
    activeBranch,
    orders,
    settings,
    updateOrderStatus,
    markDeliveryPaid,
    updateSettings,
    simulateIncomingOrder,
  } = useRestaurant();

  const [nowMs, setNowMs] = useState(Date.now());
  const [mobileColumn, setMobileColumn] = useState<'pending' | 'preparing' | 'ready'>('pending');

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 5000);
    return () => window.clearInterval(id);
  }, []);

  const pendingOrders = useMemo(
    () =>
      orders
        .filter((o) => o.status === 'pending')
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()),
    [orders]
  );

  const preparingOrders = useMemo(
    () =>
      orders
        .filter((o) => o.status === 'preparing')
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()),
    [orders]
  );

  const readyOrders = useMemo(
    () =>
      orders
        .filter((o) => o.status === 'ready' || o.status === 'on_the_way')
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()),
    [orders]
  );

  const renderTicket = (order: Order) => {
    const elapsedMin = Math.floor((nowMs - new Date(order.createdAt).getTime()) / 60000);
    const isUrgent = elapsedMin >= 15 && (order.status === 'pending' || order.status === 'preparing');

    return (
      <article
        key={order.id}
        className={`rounded-2xl bg-white border p-4 shadow-xs space-y-3.5 ${
          isUrgent ? 'border-[#D93E1E]/50 bg-[#FFF9F7]' : 'border-[#0B252E]/10'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-base font-bold text-[#0B252E]">#{order.code}</span>
              <span className="text-xs text-[#0B252E]/45">·</span>
              <span className="text-xs font-bold text-[#0B8E9A] inline-flex items-center gap-1">
                {order.channel === 'delivery' ? (
                  <>
                    <Bike className="w-3.5 h-3.5 text-[#E85231]" />
                    Delivery
                  </>
                ) : (
                  <>
                    <UtensilsCrossed className="w-3.5 h-3.5" />
                    Mesa {order.tableNumber}
                    {order.roundNumber && order.roundNumber > 1 ? ` (R${order.roundNumber})` : ''}
                  </>
                )}
              </span>
            </div>
            {order.customer && (
              <p className="text-xs text-[#0B252E]/65 mt-0.5 truncate max-w-[220px]">
                {order.customer.name} · {order.customer.address}
              </p>
            )}
          </div>

          <div
            className={`font-mono text-xs font-bold inline-flex items-center gap-1 tabular-nums ${
              isUrgent ? 'text-[#D93E1E]' : 'text-[#0B252E]/65'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            {formatElapsed(order.createdAt, nowMs)}
          </div>
        </div>

        {/* Dish list */}
        <ul className="divide-y divide-[#0B252E]/8 border-y border-[#0B252E]/8 py-2 space-y-2">
          {order.items.map((item, idx) => (
            <li key={idx} className="pt-2 first:pt-0">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-sm font-bold text-[#0B252E]">
                  <span className="font-mono text-[#0B8E9A] mr-1.5">{item.quantity}x</span>
                  {item.name}
                </p>
              </div>
              {(item.spiciness || item.notes) && (
                <p className="text-xs text-[#D93E1E] font-medium mt-0.5 flex items-center gap-1">
                  <Flame className="w-3 h-3 shrink-0" />
                  <span>{[item.spiciness, item.notes].filter(Boolean).join(' · ')}</span>
                </p>
              )}
            </li>
          ))}
        </ul>

        {/* Action buttons */}
        <div className="flex items-center gap-2">
          {order.status === 'pending' && (
            <button
              type="button"
              onClick={() => updateOrderStatus(order.id, 'preparing')}
              className="w-full min-h-[44px] rounded-xl bg-[#0B8E9A] hover:bg-[#087680] text-white font-bold text-xs transition-colors cursor-pointer"
            >
              Empezar a Preparar
            </button>
          )}

          {order.status === 'preparing' && (
            <button
              type="button"
              onClick={() => updateOrderStatus(order.id, 'ready')}
              className="w-full min-h-[44px] rounded-xl bg-[#E85231] hover:bg-[#D93E1E] text-white font-bold text-xs transition-colors cursor-pointer"
            >
              Marcar Listo para Salir
            </button>
          )}

          {order.status === 'ready' && order.channel === 'table' && (
            <button
              type="button"
              onClick={() => updateOrderStatus(order.id, 'delivered')}
              className="w-full min-h-[44px] rounded-xl bg-[#0B252E] hover:bg-[#0D3D4A] text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4 text-[#A3E635]" />
              Servido en Mesa {order.tableNumber}
            </button>
          )}

          {order.status === 'ready' && order.channel === 'delivery' && (
            <button
              type="button"
              onClick={() => updateOrderStatus(order.id, 'on_the_way')}
              className="w-full min-h-[44px] rounded-xl bg-[#0B252E] hover:bg-[#0D3D4A] text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Bike className="w-4 h-4 text-[#FDE047]" />
              Despachar Delivery
            </button>
          )}

          {order.status === 'on_the_way' && (
            <button
              type="button"
              onClick={() => markDeliveryPaid(order.id, order.paymentMethod || 'yape')}
              className="w-full min-h-[44px] rounded-xl bg-[#5C9E00] hover:bg-[#4B8200] text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              Confirmar Entrega y Cobro
            </button>
          )}
        </div>
      </article>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-28 md:pb-16">
      {/* Header Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#0B252E]/10">
        <div>
          <p className="text-xs font-semibold text-[#0B8E9A]">
            Pantalla de Cocina (KDS) · {activeBranch.name}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B252E] mt-0.5">
            Comandas · {activeBranch.shortName}
          </h1>
          <p className="text-xs sm:text-sm text-[#0B252E]/65 mt-1">
            {pendingOrders.length} en cola · {preparingOrders.length} preparando ·{' '}
            {readyOrders.length} listos para entrega
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
            className="min-h-[42px] px-3.5 rounded-xl border border-[#0B252E]/15 bg-white hover:bg-[#F6FAFB] text-xs font-semibold text-[#0B252E] inline-flex items-center gap-2 cursor-pointer"
          >
            {settings.soundEnabled ? (
              <>
                <Volume2 className="w-4 h-4 text-[#0B8E9A]" />
                Sonido activo
              </>
            ) : (
              <>
                <VolumeX className="w-4 h-4 text-[#0B252E]/45" />
                Silenciado
              </>
            )}
          </button>

          <button
            type="button"
            onClick={simulateIncomingOrder}
            className="min-h-[42px] px-4 rounded-xl bg-[#0B252E] hover:bg-[#0D3D4A] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <PlusCircle className="w-4 h-4 text-[#FDE047]" />
            Simular pedido entrante
          </button>
        </div>
      </div>

      {/* Mobile column tabs */}
      <div className="grid grid-cols-3 gap-1 p-1 bg-[#EBF3F5] rounded-xl mt-5 lg:hidden">
        {[
          { id: 'pending' as const, label: `Nuevos (${pendingOrders.length})` },
          { id: 'preparing' as const, label: `Cocina (${preparingOrders.length})` },
          { id: 'ready' as const, label: `Listos (${readyOrders.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setMobileColumn(tab.id)}
            className={`min-h-[40px] rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              mobileColumn === tab.id ? 'bg-white text-[#0B252E] shadow-xs' : 'text-[#0B252E]/65'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 3-Column KDS Board */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Column 1: Pending */}
        <section className={mobileColumn === 'pending' ? 'block' : 'hidden lg:block'}>
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="font-display text-lg font-bold text-[#0B252E]">
              01. Nuevos en Cola
            </h2>
            <span className="font-mono text-sm font-bold text-[#E85231] tabular-nums">
              {pendingOrders.length}
            </span>
          </div>
          <div className="space-y-4">
            {pendingOrders.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#0B252E]/15 p-8 text-center text-xs text-[#0B252E]/55">
                <ChefHat className="w-7 h-7 mx-auto mb-2 text-[#0B252E]/30" />
                Sin pedidos nuevos pendientes.
              </div>
            ) : (
              pendingOrders.map(renderTicket)
            )}
          </div>
        </section>

        {/* Column 2: Preparing */}
        <section className={mobileColumn === 'preparing' ? 'block' : 'hidden lg:block'}>
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="font-display text-lg font-bold text-[#0B252E]">
              02. En Preparación
            </h2>
            <span className="font-mono text-sm font-bold text-[#0B8E9A] tabular-nums">
              {preparingOrders.length}
            </span>
          </div>
          <div className="space-y-4">
            {preparingOrders.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#0B252E]/15 p-8 text-center text-xs text-[#0B252E]/55">
                Ningún plato cocinándose ahora.
              </div>
            ) : (
              preparingOrders.map(renderTicket)
            )}
          </div>
        </section>

        {/* Column 3: Ready & On the way */}
        <section className={mobileColumn === 'ready' ? 'block' : 'hidden lg:block'}>
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="font-display text-lg font-bold text-[#0B252E]">
              03. Listos y Despacho
            </h2>
            <span className="font-mono text-sm font-bold text-[#5C9E00] tabular-nums">
              {readyOrders.length}
            </span>
          </div>
          <div className="space-y-4">
            {readyOrders.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#0B252E]/15 p-8 text-center text-xs text-[#0B252E]/55">
                Sin pedidos esperando despacho.
              </div>
            ) : (
              readyOrders.map((o) => (
                <div key={o.id} className="space-y-1">
                  <p className="text-[11px] font-semibold text-[#5C9E00] px-1">
                    {STATUS_LABELS[o.status]}
                  </p>
                  {renderTicket(o)}
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
