import React, { useMemo, useState } from 'react';
import {
  BellRing,
  Bike,
  CheckCircle2,
  CreditCard,
  Plus,
  Receipt,
  UtensilsCrossed,
} from 'lucide-react';
import { STATUS_LABELS, useRestaurant } from '../store/RestaurantContext';
import { PaymentMethod } from '../types';

const PAYMENT_OPTIONS: { id: PaymentMethod; label: string }[] = [
  { id: 'yape', label: 'Yape' },
  { id: 'efectivo', label: 'Efectivo' },
  { id: 'tarjeta', label: 'Tarjeta' },
  { id: 'plin', label: 'Plin' },
];

export const TablesWaiterView: React.FC = () => {
  const {
    activeBranch,
    tables,
    orders,
    getTableOpenOrders,
    getTableOpenTotal,
    closeTableAccount,
    markDeliveryPaid,
    enterTableMode,
  } = useRestaurant();

  const [selectedTableNum, setSelectedTableNum] = useState<number>(5);
  const [selectedPayment, setSelectedPayment] = useState<PaymentMethod>('yape');

  const selectedTable = tables.find((t) => t.tableNumber === selectedTableNum) || tables[0];
  const openOrders = getTableOpenOrders(selectedTable.tableNumber);
  const openTotal = getTableOpenTotal(selectedTable.tableNumber);

  const activeDeliveries = useMemo(
    () =>
      orders.filter(
        (o) => o.channel === 'delivery' && o.status !== 'paid' && o.status !== 'cancelled'
      ),
    [orders]
  );

  const occupiedCount = tables.filter((t) => getTableOpenTotal(t.tableNumber) > 0).length;
  const billRequestsCount = tables.filter((t) => t.billRequested).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-28 md:pb-16">
      <div className="pb-6 border-b border-[#0B252E]/10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#0B8E9A]">
            Salón y Caja · {activeBranch.name}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B252E] mt-0.5">
            Mesas y Cobro · {activeBranch.shortName}
          </h1>
          <p className="text-xs sm:text-sm text-[#0B252E]/65 mt-1">
            {occupiedCount} de {tables.length} mesas ocupadas · {billRequestsCount} solicitando
            cuenta · {activeDeliveries.length} delivery activos
          </p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: 12-Table Salon Grid */}
        <div className="lg:col-span-7 space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
            {tables.map((t) => {
              const total = getTableOpenTotal(t.tableNumber);
              const rounds = getTableOpenOrders(t.tableNumber).length;
              const isOccupied = total > 0;
              const isSelected = selectedTable.tableNumber === t.tableNumber;

              return (
                <button
                  key={t.tableNumber}
                  type="button"
                  onClick={() => setSelectedTableNum(t.tableNumber)}
                  className={`text-left rounded-2xl p-4 border transition-all cursor-pointer min-h-[112px] flex flex-col justify-between ${
                    isSelected
                      ? 'bg-[#0B252E] text-white border-[#0B252E] shadow-lg'
                      : t.billRequested
                      ? 'bg-[#FFF4F1] text-[#0B252E] border-[#E85231]/50'
                      : isOccupied
                      ? 'bg-[#E3F6F8] text-[#0B252E] border-[#0B8E9A]/35'
                      : 'bg-white text-[#0B252E] border-[#0B252E]/10 hover:border-[#0B8E9A]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-base font-bold">Mesa {t.tableNumber}</span>
                    {t.billRequested && (
                      <BellRing
                        className={`w-4 h-4 ${isSelected ? 'text-[#FDE047]' : 'text-[#D93E1E]'}`}
                      />
                    )}
                  </div>

                  <div>
                    <p
                      className={`text-[11px] font-medium ${
                        isSelected
                          ? 'text-white/75'
                          : t.billRequested
                          ? 'text-[#D93E1E] font-bold'
                          : isOccupied
                          ? 'text-[#0B8E9A] font-semibold'
                          : 'text-[#0B252E]/50'
                      }`}
                    >
                      {t.billRequested
                        ? 'Pide cuenta'
                        : isOccupied
                        ? `${rounds} ronda${rounds > 1 ? 's' : ''} abierta${rounds > 1 ? 's' : ''}`
                        : `Libre · ${t.seats} pers.`}
                    </p>
                    <p
                      className={`font-mono text-base font-bold mt-1 tabular-nums ${
                        isSelected ? 'text-[#FDE047]' : 'text-[#0B252E]'
                      }`}
                    >
                      {isOccupied ? `S/ ${total.toFixed(2)}` : '—'}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Deliveries quick settlement */}
          <div className="rounded-2xl bg-white border border-[#0B252E]/10 p-5">
            <h2 className="font-display text-lg font-bold text-[#0B252E] flex items-center gap-2">
              <Bike className="w-5 h-5 text-[#E85231]" />
              Pedidos Delivery en Curso ({activeDeliveries.length})
            </h2>
            {activeDeliveries.length === 0 ? (
              <p className="text-xs text-[#0B252E]/55 mt-3">
                No hay pedidos delivery pendientes de cierre.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-[#0B252E]/8">
                {activeDeliveries.map((ord) => (
                  <div
                    key={ord.id}
                    className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#0B252E]">
                        <span className="font-mono text-[#0B8E9A]">#{ord.code}</span> ·{' '}
                        {ord.customer?.name}
                      </p>
                      <p className="text-xs text-[#0B252E]/65 mt-0.5">
                        {ord.customer?.address} · {STATUS_LABELS[ord.status]} ·{' '}
                        {(ord.paymentMethod || 'yape').toUpperCase()}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-sm font-bold text-[#0B252E] tabular-nums">
                        S/ {ord.total.toFixed(2)}
                      </span>
                      <button
                        type="button"
                        onClick={() => markDeliveryPaid(ord.id, ord.paymentMethod || 'yape')}
                        className="min-h-[38px] px-3.5 rounded-xl bg-[#5C9E00] hover:bg-[#4B8200] text-white text-xs font-bold whitespace-nowrap cursor-pointer"
                      >
                        Cerrar entrega
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Selected Table Account & Checkout Panel */}
        <aside className="lg:col-span-5 rounded-2xl bg-white border border-[#0B252E]/10 p-5 sm:p-6 space-y-5 lg:sticky lg:top-20">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#0B8E9A]">Detalle de salón</p>
              <h2 className="font-display text-2xl font-bold text-[#0B252E]">
                Mesa {selectedTable.tableNumber}
              </h2>
              <p className="text-xs text-[#0B252E]/60 mt-0.5">
                {selectedTable.billRequested
                  ? 'El cliente solicitó la cuenta desde su celular'
                  : openOrders.length > 0
                  ? 'Consumo abierto · Puede seguir agregando platos'
                  : 'Mesa libre lista para nuevos clientes'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => enterTableMode(selectedTable.tableNumber)}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#E3F6F8] hover:bg-[#0B8E9A] hover:text-white text-[#0B8E9A] text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Tomar pedido
            </button>
          </div>

          {openOrders.length === 0 ? (
            <div className="rounded-2xl bg-[#F6FAFB] p-8 text-center">
              <UtensilsCrossed className="w-8 h-8 text-[#0B252E]/30 mx-auto mb-2" />
              <p className="text-sm font-semibold text-[#0B252E]">Sin consumos activos</p>
              <p className="text-xs text-[#0B252E]/60 mt-1">
                Cuando un cliente escanee el QR de Mesa {selectedTable.tableNumber} o el mozo tome
                un pedido, la cuenta aparecerá aquí.
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-3 max-h-[320px] overflow-y-auto pr-1">
                {openOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="rounded-xl bg-[#F6FAFB] border border-[#0B252E]/8 p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#0B252E]">
                        Ronda #{ord.roundNumber || 1} ·{' '}
                        <span className="font-mono text-[#0B8E9A]">#{ord.code}</span>
                      </span>
                      <span className="font-semibold text-[#E85231]">
                        {STATUS_LABELS[ord.status]}
                      </span>
                    </div>
                    <ul className="space-y-1 text-xs text-[#0B252E]/80">
                      {ord.items.map((it, idx) => (
                        <li key={idx} className="flex justify-between gap-2">
                          <span>
                            <strong className="font-mono">{it.quantity}x</strong> {it.name}
                          </span>
                          <span className="font-mono tabular-nums whitespace-nowrap">
                            S/ {(it.price * it.quantity).toFixed(2)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-[#0B252E]/10 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#0B252E]/75">Total a cobrar</span>
                  <span className="font-mono text-2xl font-bold text-[#0B252E] tabular-nums">
                    S/ {openTotal.toFixed(2)}
                  </span>
                </div>

                <div>
                  <p className="text-xs font-semibold text-[#0B252E]/70 mb-2 flex items-center gap-1.5">
                    <CreditCard className="w-3.5 h-3.5 text-[#0B8E9A]" />
                    Medio de pago en caja
                  </p>
                  <div className="grid grid-cols-4 gap-2">
                    {PAYMENT_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSelectedPayment(opt.id)}
                        className={`min-h-[40px] rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                          selectedPayment === opt.id
                            ? 'bg-[#0B252E] text-white border-[#0B252E]'
                            : 'bg-white text-[#0B252E] border-[#0B252E]/15 hover:border-[#0B8E9A]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => closeTableAccount(selectedTable.tableNumber, selectedPayment)}
                  className="w-full min-h-[50px] rounded-xl bg-[#0B8E9A] hover:bg-[#087680] text-white font-bold text-sm inline-flex items-center justify-center gap-2 shadow-lg shadow-[#0B8E9A]/20 transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <Receipt className="w-4 h-4" />
                  <span>Cobrar S/ {openTotal.toFixed(2)} y Liberar Mesa</span>
                </button>
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
};
