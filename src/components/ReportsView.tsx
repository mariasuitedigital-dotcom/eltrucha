import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Download,
  Store,
  TrendingUp,
} from 'lucide-react';
import { MENU_CATEGORIES } from '../data/menuData';
import { STATUS_LABELS, useRestaurant } from '../store/RestaurantContext';
import { BranchId } from '../types';

type ReportScope = 'all' | BranchId;

export const ReportsView: React.FC = () => {
  const { branches, allOrders, menu, getBranchMenu, selectBranch, setView } = useRestaurant();
  const [scope, setScope] = useState<ReportScope>('all');

  const branchNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    branches.forEach((b) => {
      map[b.id] = b.shortName;
    });
    return map;
  }, [branches]);

  const scopedOrders = useMemo(
    () => (scope === 'all' ? allOrders : allOrders.filter((o) => o.branchId === scope)),
    [allOrders, scope]
  );

  const metrics = useMemo(() => {
    const paidOrders = scopedOrders.filter((o) => o.status === 'paid');
    const openOrders = scopedOrders.filter((o) => o.status !== 'paid' && o.status !== 'cancelled');

    const totalRevenue = paidOrders.reduce((s, o) => s + o.total, 0);
    const pendingRevenue = openOrders.reduce((s, o) => s + o.total, 0);
    const avgTicket = paidOrders.length > 0 ? totalRevenue / paidOrders.length : 0;

    const deliveryRev = paidOrders
      .filter((o) => o.channel === 'delivery')
      .reduce((s, o) => s + o.total, 0);
    const tableRev = paidOrders
      .filter((o) => o.channel === 'table')
      .reduce((s, o) => s + o.total, 0);

    // Payment method totals
    const paymentTotals: Record<string, number> = {
      yape: 0,
      efectivo: 0,
      tarjeta: 0,
      plin: 0,
    };
    paidOrders.forEach((o) => {
      const m = o.paymentMethod || 'efectivo';
      paymentTotals[m] = (paymentTotals[m] || 0) + o.total;
    });

    // Dish & Category rankings across all non-cancelled orders today
    const dishMap = new Map<string, { name: string; qty: number; revenue: number }>();
    const catMap = new Map<string, number>();

    scopedOrders
      .filter((o) => o.status !== 'cancelled')
      .forEach((ord) => {
        ord.items.forEach((item) => {
          const prev = dishMap.get(item.menuItemId) || {
            name: item.name,
            qty: 0,
            revenue: 0,
          };
          prev.qty += item.quantity;
          prev.revenue += item.price * item.quantity;
          dishMap.set(item.menuItemId, prev);

          const menuItem = menu.find((m) => m.id === item.menuItemId);
          if (menuItem) {
            catMap.set(
              menuItem.categoryId,
              (catMap.get(menuItem.categoryId) || 0) + item.price * item.quantity
            );
          }
        });
      });

    const topDishes = Array.from(dishMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);

    const categorySales = MENU_CATEGORIES.map((c) => ({
      id: c.id,
      name: c.shortName,
      amount: catMap.get(c.id) || 0,
    }))
      .filter((c) => c.amount > 0)
      .sort((a, b) => b.amount - a.amount);

    const maxCatAmount = Math.max(1, ...categorySales.map((c) => c.amount));

    // Per-branch comparison stats (always computed from allOrders)
    const branchBreakdown = branches.map((b) => {
      const bOrders = allOrders.filter((o) => o.branchId === b.id);
      const bPaid = bOrders.filter((o) => o.status === 'paid');
      const bOpen = bOrders.filter((o) => o.status !== 'paid' && o.status !== 'cancelled');
      const paidRev = bPaid.reduce((s, o) => s + o.total, 0);
      const openRev = bOpen.reduce((s, o) => s + o.total, 0);
      return {
        branch: b,
        paidRev,
        openRev,
        paidCount: bPaid.length,
        openCount: bOpen.length,
      };
    });
    const combinedPaidRev = Math.max(
      1,
      branchBreakdown.reduce((s, b) => s + b.paidRev, 0)
    );

    // Low stock watchlist across selected scope
    const targetBranches =
      scope === 'all' ? branches : branches.filter((b) => b.id === scope);
    const lowStockItems = targetBranches
      .flatMap((b) =>
        getBranchMenu(b.id)
          .filter((m) => m.stock <= m.lowStockThreshold)
          .map((m) => ({
            ...m,
            branchId: b.id,
            branchShortName: b.shortName,
          }))
      )
      .sort((a, b) => a.stock - b.stock);

    return {
      paidOrders,
      openOrders,
      totalRevenue,
      pendingRevenue,
      avgTicket,
      deliveryRev,
      tableRev,
      paymentTotals,
      topDishes,
      categorySales,
      maxCatAmount,
      branchBreakdown,
      combinedPaidRev,
      lowStockItems,
    };
  }, [allOrders, branches, getBranchMenu, menu, scope, scopedOrders]);

  const activeScopeLabel =
    scope === 'all'
      ? 'Consolidado (2 Locales)'
      : branches.find((b) => b.id === scope)?.name || scope;

  const handleExportCSV = () => {
    const header = [
      'Codigo',
      'Local',
      'Canal',
      'Mesa',
      'Estado',
      'Pago',
      'Subtotal',
      'Delivery',
      'Total',
      'Fecha',
    ];
    const rows = scopedOrders.map((o) => [
      o.code,
      branchNameMap[o.branchId] || o.branchId,
      o.channel === 'delivery' ? 'Delivery' : 'Salon',
      o.tableNumber ? `Mesa ${o.tableNumber}` : '-',
      STATUS_LABELS[o.status],
      (o.paymentMethod || 'Pendiente').toUpperCase(),
      o.subtotal.toFixed(2),
      o.deliveryFee.toFixed(2),
      o.total.toFixed(2),
      new Date(o.createdAt).toLocaleString('es-PE'),
    ]);
    const csv = [header, ...rows].map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `reporte-el-trucha-${scope}-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleGoRestock = (branchId?: BranchId) => {
    if (branchId) {
      selectBranch(branchId);
    } else if (scope !== 'all') {
      selectBranch(scope);
    }
    setView('admin');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-28 md:pb-16">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#0B252E]/10">
        <div>
          <p className="text-xs font-semibold text-[#0B8E9A]">
            Control de Gestión Diaria · {activeScopeLabel}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B252E] mt-0.5">
            Reportes de Ventas y Stock
          </h1>
          <p className="text-xs sm:text-sm text-[#0B252E]/65 mt-1">
            Compara ambos locales en vivo o filtra las ventas y stock de una sola sede.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* 3-Way Scope Switcher */}
          <div className="inline-flex items-center p-1 rounded-xl bg-[#0B252E]/6 border border-[#0B252E]/10">
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`px-3 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                scope === 'all'
                  ? 'bg-[#0B252E] text-white shadow-xs'
                  : 'text-[#0B252E]/70 hover:text-[#0B252E]'
              }`}
            >
              Todos (2 Locales)
            </button>
            {branches.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setScope(b.id)}
                className={`px-3 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  scope === b.id
                    ? 'bg-[#0B252E] text-white shadow-xs'
                    : 'text-[#0B252E]/70 hover:text-[#0B252E]'
                }`}
              >
                {b.name}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportCSV}
            className="min-h-[40px] px-4 rounded-xl bg-[#0B252E] hover:bg-[#0D3D4A] text-white text-xs font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#FDE047]" />
            Exportar CSV
          </button>
        </div>
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white border border-[#0B252E]/10 p-5">
          <p className="text-xs text-[#0B252E]/60 font-medium">Ventas cobradas hoy</p>
          <p className="font-mono text-3xl font-bold text-[#0B252E] mt-2 tabular-nums">
            S/ {metrics.totalRevenue.toFixed(2)}
          </p>
          <p className="text-xs text-[#5C9E00] font-semibold mt-1.5">
            {metrics.paidOrders.length} ventas cerradas
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-[#0B252E]/10 p-5">
          <p className="text-xs text-[#0B252E]/60 font-medium">Por cobrar en salón / ruta</p>
          <p className="font-mono text-3xl font-bold text-[#0B8E9A] mt-2 tabular-nums">
            S/ {metrics.pendingRevenue.toFixed(2)}
          </p>
          <p className="text-xs text-[#0B252E]/60 mt-1.5">
            {metrics.openOrders.length} pedidos activos ahora
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-[#0B252E]/10 p-5">
          <p className="text-xs text-[#0B252E]/60 font-medium">Ticket promedio</p>
          <p className="font-mono text-3xl font-bold text-[#0B252E] mt-2 tabular-nums">
            S/ {metrics.avgTicket.toFixed(2)}
          </p>
          <p className="text-xs text-[#0B252E]/60 mt-1.5">Por venta completada</p>
        </div>

        <div className="rounded-2xl bg-white border border-[#0B252E]/10 p-5">
          <p className="text-xs text-[#0B252E]/60 font-medium">Canal cobrado (Delivery / Salón)</p>
          <p className="font-mono text-xl font-bold text-[#0B252E] mt-2.5 tabular-nums">
            S/ {metrics.deliveryRev.toFixed(0)} <span className="text-[#0B252E]/35">/</span> S/{' '}
            {metrics.tableRev.toFixed(0)}
          </p>
          <p className="text-xs text-[#0B252E]/60 mt-2">
            Yape: S/ {(metrics.paymentTotals.yape || 0).toFixed(0)} · Efectivo: S/{' '}
            {(metrics.paymentTotals.efectivo || 0).toFixed(0)}
          </p>
        </div>
      </div>

      {/* Branch-vs-Branch Comparison (Visible in Consolidated Mode) */}
      {scope === 'all' && (
        <section className="mt-6 rounded-2xl bg-white border border-[#0B252E]/10 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="font-display text-lg font-bold text-[#0B252E] flex items-center gap-2">
              <Store className="w-5 h-5 text-[#0B8E9A]" />
              Comparativa por Local (Hoy)
            </h2>
            <span className="text-xs text-[#0B252E]/55">
              Toca un local para abrir su reporte individual
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {metrics.branchBreakdown.map((item, idx) => {
              const sharePct = Math.round((item.paidRev / metrics.combinedPaidRev) * 100);
              const barColor = idx === 0 ? 'bg-[#0B8E9A]' : 'bg-[#E85231]';
              return (
                <button
                  key={item.branch.id}
                  type="button"
                  onClick={() => setScope(item.branch.id)}
                  className="text-left rounded-xl border border-[#0B252E]/10 bg-[#F6FAFB]/70 hover:bg-[#F6FAFB] hover:border-[#0B8E9A]/40 p-4 transition-all cursor-pointer group"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-display font-bold text-base text-[#0B252E] group-hover:text-[#0B8E9A] transition-colors">
                        {item.branch.name}
                      </p>
                      <p className="text-xs text-[#0B252E]/55">{item.branch.address}</p>
                    </div>
                    <span className="font-mono text-xs font-bold text-[#0B252E]/70 tabular-nums">
                      {sharePct}% del total
                    </span>
                  </div>

                  <div className="mt-3 flex items-baseline justify-between gap-2">
                    <p className="font-mono text-2xl font-bold text-[#0B252E] tabular-nums">
                      S/ {item.paidRev.toFixed(2)}
                    </p>
                    <p className="text-xs text-[#0B252E]/65 tabular-nums">
                      {item.paidCount} cerradas ·{' '}
                      <span className="font-semibold text-[#0B8E9A]">
                        S/ {item.openRev.toFixed(2)} abiertas ({item.openCount})
                      </span>
                    </p>
                  </div>

                  <div className="mt-3 h-2.5 w-full rounded-full bg-[#0B252E]/8 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                      style={{ width: `${Math.max(6, sharePct)}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Analytics Row */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Category Bar Chart */}
        <section className="lg:col-span-7 rounded-2xl bg-white border border-[#0B252E]/10 p-5 sm:p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-lg font-bold text-[#0B252E] flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-[#0B8E9A]" />
              Ingresos por Categoría (Hoy)
            </h2>
            <span className="text-xs text-[#0B252E]/55">Incluye cuentas abiertas</span>
          </div>

          <div className="space-y-4">
            {metrics.categorySales.map((cat, idx) => {
              const pct = Math.max(8, Math.round((cat.amount / metrics.maxCatAmount) * 100));
              const barColors = [
                'bg-[#0B8E9A]',
                'bg-[#E85231]',
                'bg-[#F59E0B]',
                'bg-[#5C9E00]',
                'bg-[#0B252E]',
              ];
              return (
                <div key={cat.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#0B252E]">{cat.name}</span>
                    <span className="font-mono font-bold text-[#0B252E] tabular-nums">
                      S/ {cat.amount.toFixed(2)}
                    </span>
                  </div>
                  <div className="h-3 w-full rounded-full bg-[#F2F7F8] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        barColors[idx % barColors.length]
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Top Dishes & Low Stock Watchlist */}
        <div className="lg:col-span-5 space-y-6">
          <section className="rounded-2xl bg-white border border-[#0B252E]/10 p-5 sm:p-6">
            <h2 className="font-display text-lg font-bold text-[#0B252E] flex items-center gap-2 mb-4">
              <TrendingUp className="w-5 h-5 text-[#E85231]" />
              Platos Más Vendidos
            </h2>
            <div className="divide-y divide-[#0B252E]/8">
              {metrics.topDishes.map((dish, idx) => (
                <div
                  key={dish.name}
                  className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono text-xs font-bold text-[#0B8E9A] w-5">
                      0{idx + 1}
                    </span>
                    <span className="text-sm font-semibold text-[#0B252E] truncate">
                      {dish.name}
                    </span>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-xs font-bold text-[#0B252E] tabular-nums">
                      S/ {dish.revenue.toFixed(2)}
                    </p>
                    <p className="text-[11px] text-[#0B252E]/55 tabular-nums">{dish.qty} uds.</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl bg-white border border-[#0B252E]/10 p-5 sm:p-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-base font-bold text-[#0B252E] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#D97706]" />
                Alertas de Stock ({metrics.lowStockItems.length})
              </h2>
              <button
                type="button"
                onClick={() => handleGoRestock()}
                className="text-xs font-bold text-[#0B8E9A] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                Reponer
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
            {metrics.lowStockItems.length === 0 ? (
              <p className="text-xs text-[#0B252E]/60">
                Todo el inventario tiene stock saludable por ahora.
              </p>
            ) : (
              <div className="space-y-2">
                {metrics.lowStockItems.slice(0, 6).map((item) => (
                  <button
                    key={`${item.branchId}-${item.id}`}
                    type="button"
                    onClick={() => handleGoRestock(item.branchId)}
                    className="w-full text-left flex items-center justify-between gap-2 text-xs py-1.5 border-b border-[#0B252E]/6 last:border-0 hover:text-[#0B8E9A] transition-colors cursor-pointer"
                  >
                    <span className="font-semibold text-[#0B252E] truncate">
                      {item.name}
                      {scope === 'all' && (
                        <span className="ml-1.5 text-[11px] font-medium text-[#0B8E9A]">
                          · {item.branchShortName}
                        </span>
                      )}
                    </span>
                    <span
                      className={`font-mono font-bold tabular-nums shrink-0 ${
                        item.stock === 0 ? 'text-[#D93E1E]' : 'text-[#D97706]'
                      }`}
                    >
                      {item.stock === 0 ? 'AGOTADO' : `${item.stock} disp.`}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Daily Orders Ledger Table */}
      <section className="mt-6 rounded-2xl bg-white border border-[#0B252E]/10 overflow-hidden">
        <div className="p-5 border-b border-[#0B252E]/8 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-[#0B252E]">
            Registro Completo de Pedidos de Hoy
          </h2>
          <span className="text-xs font-semibold text-[#0B252E]/55">
            {scopedOrders.length} pedidos · {activeScopeLabel}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-[#F6FAFB] text-[#0B252E]/60 border-b border-[#0B252E]/10">
                <th className="py-3 px-4 font-semibold">Código</th>
                <th className="py-3 px-4 font-semibold">Local</th>
                <th className="py-3 px-4 font-semibold">Canal / Cliente</th>
                <th className="py-3 px-4 font-semibold">Detalle</th>
                <th className="py-3 px-4 font-semibold">Estado</th>
                <th className="py-3 px-4 font-semibold">Pago</th>
                <th className="py-3 px-4 font-semibold text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0B252E]/8">
              {scopedOrders.map((ord) => (
                <tr key={ord.id} className="hover:bg-[#F6FAFB]/60">
                  <td className="py-3.5 px-4 font-mono font-bold text-[#0B8E9A] whitespace-nowrap">
                    #{ord.code}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-bold text-[#0B252E] whitespace-nowrap">
                    {branchNameMap[ord.branchId] || ord.branchId}
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-[#0B252E]">
                      {ord.channel === 'delivery'
                        ? `Delivery · ${ord.customer?.name || 'Cliente'}`
                        : `Salón · Mesa ${ord.tableNumber}`}
                    </p>
                    <p className="text-[11px] text-[#0B252E]/55">
                      {new Date(ord.createdAt).toLocaleTimeString('es-PE', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#0B252E]/75 max-w-xs truncate">
                    {ord.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-semibold text-[#0B252E] whitespace-nowrap">
                    {STATUS_LABELS[ord.status]}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-mono uppercase text-[#0B252E]/70 whitespace-nowrap">
                    {ord.paymentMethod || 'Abierta'}
                  </td>
                  <td className="py-3.5 px-4 font-mono font-bold text-right text-[#0B252E] tabular-nums whitespace-nowrap">
                    S/ {ord.total.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

