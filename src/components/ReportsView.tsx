import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Download,
  TrendingUp,
} from 'lucide-react';
import { MENU_CATEGORIES } from '../data/menuData';
import { STATUS_LABELS, useRestaurant } from '../store/RestaurantContext';

export const ReportsView: React.FC = () => {
  const { orders, menu, setView } = useRestaurant();

  const metrics = useMemo(() => {
    const paidOrders = orders.filter((o) => o.status === 'paid');
    const openOrders = orders.filter((o) => o.status !== 'paid' && o.status !== 'cancelled');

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

    orders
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

    const lowStockItems = menu
      .filter((m) => m.stock <= m.lowStockThreshold)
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
      lowStockItems,
    };
  }, [menu, orders]);

  const handleExportCSV = () => {
    const header = ['Codigo', 'Canal', 'Mesa', 'Estado', 'Pago', 'Subtotal', 'Delivery', 'Total', 'Fecha'];
    const rows = orders.map((o) => [
      o.code,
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
    link.download = `reporte-ventas-el-trucha-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-28 md:pb-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#0B252E]/10">
        <div>
          <p className="text-xs font-semibold text-[#0B8E9A]">Control de Gestión Diaria</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B252E] mt-0.5">
            Reportes de Ventas y Stock
          </h1>
          <p className="text-xs sm:text-sm text-[#0B252E]/65 mt-1">
            Resumen actualizado al instante con cada pedido de Delivery y Salón.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCSV}
          className="min-h-[42px] px-4 rounded-xl bg-[#0B252E] hover:bg-[#0D3D4A] text-white text-xs font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4 text-[#FDE047]" />
          Exportar CSV del día
        </button>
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
                <div key={dish.name} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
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
                onClick={() => setView('admin')}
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
                {metrics.lowStockItems.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between text-xs py-1.5 border-b border-[#0B252E]/6 last:border-0"
                  >
                    <span className="font-semibold text-[#0B252E]">{item.name}</span>
                    <span
                      className={`font-mono font-bold tabular-nums ${
                        item.stock === 0 ? 'text-[#D93E1E]' : 'text-[#D97706]'
                      }`}
                    >
                      {item.stock === 0 ? 'AGOTADO' : `${item.stock} disp.`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Daily Orders Ledger Table */}
      <section className="mt-6 rounded-2xl bg-white border border-[#0B252E]/10 overflow-hidden">
        <div className="p-5 border-b border-[#0B252E]/8">
          <h2 className="font-display text-lg font-bold text-[#0B252E]">
            Registro Completo de Pedidos de Hoy
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-[#F6FAFB] text-[#0B252E]/60 border-b border-[#0B252E]/10">
                <th className="py-3 px-4 font-semibold">Código</th>
                <th className="py-3 px-4 font-semibold">Canal / Cliente</th>
                <th className="py-3 px-4 font-semibold">Detalle</th>
                <th className="py-3 px-4 font-semibold">Estado</th>
                <th className="py-3 px-4 font-semibold">Pago</th>
                <th className="py-3 px-4 font-semibold text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0B252E]/8">
              {orders.map((ord) => (
                <tr key={ord.id} className="hover:bg-[#F6FAFB]/60">
                  <td className="py-3.5 px-4 font-mono font-bold text-[#0B8E9A] whitespace-nowrap">
                    #{ord.code}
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
