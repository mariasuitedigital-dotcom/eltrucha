import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BellRing,
  CheckCircle2,
  ChefHat,
  Plus,
  Receipt,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { STATUS_LABELS, useRestaurant } from '../store/RestaurantContext';
import { PaymentMethod } from '../types';

const PAYMENT_OPTIONS: { id: PaymentMethod; label: string }[] = [
  { id: 'yape', label: 'Yape' },
  { id: 'efectivo', label: 'Efectivo' },
  { id: 'tarjeta', label: 'Tarjeta' },
  { id: 'plin', label: 'Plin' },
];

export const WaiterView: React.FC = () => {
  const {
    activeBranch,
    orders,
    tables,
    updateOrderStatus,
    closeTableAccount,
    getTableOpenOrders,
    getTableOpenTotal,
    enterTableMode,
  } = useRestaurant();

  const [paymentByTable, setPaymentByTable] = useState<Record<number, PaymentMethod>>({});
  const [inspectTableNum, setInspectTableNum] = useState<number | null>(null);

  const readyToServe = useMemo(
    () =>
      orders
        .filter((o) => o.channel === 'table' && o.status === 'ready')
        .sort((a, b) => new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime()),
    [orders]
  );

  const billRequests = useMemo(
    () => tables.filter((t) => t.billRequested && getTableOpenTotal(t.tableNumber) > 0),
    [getTableOpenTotal, tables]
  );

  const getPayMethod = (tableNum: number): PaymentMethod => paymentByTable[tableNum] || 'yape';

  const setPayMethod = (tableNum: number, method: PaymentMethod) => {
    setPaymentByTable((prev) => ({ ...prev, [tableNum]: method }));
  };

  const inspectTable = inspectTableNum
    ? tables.find((t) => t.tableNumber === inspectTableNum) || null
    : null;
  const inspectOrders = inspectTable ? getTableOpenOrders(inspectTable.tableNumber) : [];
  const inspectTotal = inspectTable ? getTableOpenTotal(inspectTable.tableNumber) : 0;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 pb-28 md:pb-16 space-y-6">
      {/* Compact Header Summary */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#0B8E9A]">
            Salón en vivo · {activeBranch.name}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B252E]">
            Alertas de Mozo
          </h1>
        </div>
        <div className="text-right font-mono text-xs font-bold text-[#0B252E]/70 tabular-nums">
          <p className="text-[#0B8E9A]">{readyToServe.length} por recoger</p>
          <p className="text-[#E85231]">{billRequests.length} cuentas</p>
        </div>
      </div>

      {/* Priority 1 & 2: Two Actionable Queues Side by Side on Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Queue A: Ready Dishes in Kitchen */}
        <section className="rounded-2xl bg-white border border-[#0B252E]/10 p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#0B252E] flex items-center gap-2">
              <ChefHat className="w-5 h-5 text-[#0B8E9A]" />
              Listos en Cocina
            </h2>
            <span className="font-mono text-sm font-bold text-[#0B8E9A] tabular-nums">
              {readyToServe.length}
            </span>
          </div>

          {readyToServe.length === 0 ? (
            <div className="rounded-xl bg-[#F6FAFB] p-6 text-center text-xs text-[#0B252E]/55">
              Sin platos esperando recojo en barra.
            </div>
          ) : (
            <div className="space-y-3">
              {readyToServe.map((ord) => (
                <div
                  key={ord.id}
                  className="rounded-2xl bg-[#E3F6F8]/65 border border-[#0B8E9A]/25 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-lg font-extrabold text-[#0B252E]">
                      Mesa {ord.tableNumber}
                    </span>
                    <span className="font-mono text-xs font-bold text-[#0B8E9A]">#{ord.code}</span>
                  </div>

                  <ul className="space-y-1 text-sm text-[#0B252E]">
                    {ord.items.map((item, idx) => (
                      <li key={idx} className="font-semibold">
                        <span className="font-mono text-[#0B8E9A] mr-1.5">{item.quantity}x</span>
                        {item.name}
                      </li>
                    ))}
                  </ul>

                  <button
                    type="button"
                    onClick={() => updateOrderStatus(ord.id, 'delivered')}
                    className="w-full min-h-[46px] rounded-xl bg-[#0B8E9A] hover:bg-[#087680] text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Servido en Mesa {ord.tableNumber}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Queue B: Tables Requesting the Bill */}
        <section className="rounded-2xl bg-white border border-[#0B252E]/10 p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#0B252E] flex items-center gap-2">
              <BellRing className="w-5 h-5 text-[#E85231]" />
              Pidiendo la Cuenta
            </h2>
            <span className="font-mono text-sm font-bold text-[#E85231] tabular-nums">
              {billRequests.length}
            </span>
          </div>

          {billRequests.length === 0 ? (
            <div className="rounded-xl bg-[#F6FAFB] p-6 text-center text-xs text-[#0B252E]/55">
              Ninguna mesa ha solicitado la cuenta todavía.
            </div>
          ) : (
            <div className="space-y-3">
              {billRequests.map((table) => {
                const total = getTableOpenTotal(table.tableNumber);
                const pay = getPayMethod(table.tableNumber);
                return (
                  <div
                    key={table.tableNumber}
                    className="rounded-2xl bg-[#FFF5F2] border border-[#E85231]/30 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-lg font-extrabold text-[#0B252E]">
                        Mesa {table.tableNumber}
                      </span>
                      <span className="font-mono text-xl font-bold text-[#0B252E] tabular-nums">
                        S/ {total.toFixed(2)}
                      </span>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5">
                      {PAYMENT_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setPayMethod(table.tableNumber, opt.id)}
                          className={`min-h-[38px] rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                            pay === opt.id
                              ? 'bg-[#0B252E] text-white border-[#0B252E]'
                              : 'bg-white text-[#0B252E] border-[#0B252E]/12'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => closeTableAccount(table.tableNumber, pay)}
                      className="w-full min-h-[46px] rounded-xl bg-[#E85231] hover:bg-[#D93E1E] text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <Receipt className="w-4 h-4" />
                      Cobrar S/ {total.toFixed(2)} y Liberar
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Quick 12-Table Tap Grid */}
      <section className="rounded-2xl bg-white border border-[#0B252E]/10 p-4 sm:p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg font-bold text-[#0B252E] flex items-center gap-2">
            <UtensilsCrossed className="w-5 h-5 text-[#0B8E9A]" />
            Mesas del Salón
          </h2>
          <span className="text-xs text-[#0B252E]/55">Toca para pedir o cobrar</span>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
          {tables.map((t) => {
            const total = getTableOpenTotal(t.tableNumber);
            const hasReady = readyToServe.some((o) => o.tableNumber === t.tableNumber);
            const isBusy = total > 0;
            return (
              <button
                key={t.tableNumber}
                type="button"
                onClick={() => setInspectTableNum(t.tableNumber)}
                className={`min-h-[78px] rounded-2xl p-3 text-left border transition-all cursor-pointer flex flex-col justify-between ${
                  t.billRequested
                    ? 'bg-[#FFF5F2] border-[#E85231]/50 text-[#0B252E]'
                    : hasReady
                    ? 'bg-[#E3F6F8] border-[#0B8E9A] text-[#0B252E]'
                    : isBusy
                    ? 'bg-[#F2F7F8] border-[#0B8E9A]/30 text-[#0B252E]'
                    : 'bg-white border-[#0B252E]/10 hover:border-[#0B8E9A] text-[#0B252E]'
                }`}
              >
                <span className="font-display text-sm font-bold">Mesa {t.tableNumber}</span>
                <div>
                  <p className="text-[10px] font-bold text-[#0B252E]/65">
                    {t.billRequested ? 'Cuenta' : hasReady ? 'Listo' : isBusy ? 'Ocupada' : 'Libre'}
                  </p>
                  <p className="font-mono text-xs font-bold tabular-nums">
                    {isBusy ? `S/ ${total.toFixed(0)}` : '—'}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Quick Table Action Sheet */}
      <AnimatePresence>
        {inspectTable && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#062129]/60 backdrop-blur-sm p-0 sm:p-4"
            onClick={() => setInspectTableNum(null)}
          >
            <motion.div
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-6 shadow-2xl space-y-5 max-h-[88vh] overflow-y-auto"
            >
              <div className="w-10 h-1.5 bg-[#0B252E]/15 rounded-full mx-auto sm:hidden" />

              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-2xl font-bold text-[#0B252E]">
                    Mesa {inspectTable.tableNumber}
                  </h3>
                  <p className="text-xs text-[#0B252E]/60">
                    {inspectTotal > 0 ? `Cuenta abierta · S/ ${inspectTotal.toFixed(2)}` : 'Mesa libre'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectTableNum(null)}
                  aria-label="Cerrar"
                  className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#0B252E]/60 hover:bg-[#0B252E]/5 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  const num = inspectTable.tableNumber;
                  setInspectTableNum(null);
                  enterTableMode(num);
                }}
                className="w-full min-h-[48px] rounded-xl bg-[#0B8E9A] hover:bg-[#087680] text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Tomar pedido para Mesa {inspectTable.tableNumber}
              </button>

              {inspectOrders.length > 0 && (
                <div className="space-y-4 pt-3 border-t border-[#0B252E]/10">
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {inspectOrders.map((ord) => (
                      <div
                        key={ord.id}
                        className="rounded-xl bg-[#F6FAFB] p-3 text-xs space-y-1.5"
                      >
                        <div className="flex justify-between font-bold text-[#0B252E]">
                          <span>
                            Ronda #{ord.roundNumber || 1} · #{ord.code}
                          </span>
                          <span className="text-[#0B8E9A]">{STATUS_LABELS[ord.status]}</span>
                        </div>
                        {ord.items.map((it, idx) => (
                          <div key={idx} className="flex justify-between text-[#0B252E]/80">
                            <span>
                              {it.quantity}x {it.name}
                            </span>
                            <span className="font-mono tabular-nums">
                              S/ {(it.price * it.quantity).toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-4 gap-1.5">
                    {PAYMENT_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPayMethod(inspectTable.tableNumber, opt.id)}
                        className={`min-h-[38px] rounded-lg text-xs font-bold border cursor-pointer ${
                          getPayMethod(inspectTable.tableNumber) === opt.id
                            ? 'bg-[#0B252E] text-white border-[#0B252E]'
                            : 'bg-white text-[#0B252E] border-[#0B252E]/12'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      closeTableAccount(
                        inspectTable.tableNumber,
                        getPayMethod(inspectTable.tableNumber)
                      );
                      setInspectTableNum(null);
                    }}
                    className="w-full min-h-[48px] rounded-xl bg-[#E85231] hover:bg-[#D93E1E] text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Receipt className="w-4 h-4" />
                    Cobrar S/ {inspectTotal.toFixed(2)} y Cerrar
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
