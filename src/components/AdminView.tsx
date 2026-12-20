import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  AlertTriangle,
  Download,
  MapPin,
  Minus,
  Package,
  Plus,
  QrCode,
  RotateCcw,
  Search,
  Settings,
  Sliders,
} from 'lucide-react';
import { IMAGES, MENU_CATEGORIES } from '../data/menuData';
import { useRestaurant } from '../store/RestaurantContext';
import { DishImage } from './DishImage';

export const AdminView: React.FC = () => {
  const {
    branches,
    activeBranch,
    selectBranch,
    updateBranch,
    menu,
    settings,
    adjustItemStock,
    updateItemStock,
    updateMenuItem,
    updateSettings,
    enterTableMode,
    resetDemoData,
  } = useRestaurant();

  const [tab, setTab] = useState<'stock' | 'qr' | 'settings'>('stock');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out'>('all');
  const [search, setSearch] = useState('');
  const [qrMap, setQrMap] = useState<Record<number, string>>({});

  // Generate scannable QR data URLs for activeBranch Mesa 1..12 (?local=centro&mesa=1)
  useEffect(() => {
    if (tab !== 'qr') return;
    let active = true;
    const baseUrl = `${window.location.origin}${window.location.pathname}`;
    Promise.all(
      Array.from({ length: 12 }, (_, idx) => idx + 1).map(async (mesaNum) => {
        const url = `${baseUrl}?local=${activeBranch.id}&mesa=${mesaNum}`;
        const dataUrl = await QRCode.toDataURL(url, {
          width: 240,
          margin: 2,
          color: { dark: '#0B252E', light: '#FFFFFF' },
        });
        return [mesaNum, dataUrl] as const;
      })
    ).then((entries) => {
      if (!active) return;
      const next: Record<number, string> = {};
      entries.forEach(([n, url]) => {
        next[n] = url;
      });
      setQrMap(next);
    });
    return () => {
      active = false;
    };
  }, [tab, activeBranch.id]);

  const lowStockCount = useMemo(
    () => menu.filter((m) => m.stock > 0 && m.stock <= m.lowStockThreshold).length,
    [menu]
  );
  const outStockCount = useMemo(() => menu.filter((m) => m.stock === 0).length, [menu]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menu.filter((m) => {
      if (stockFilter === 'low' && !(m.stock > 0 && m.stock <= m.lowStockThreshold)) return false;
      if (stockFilter === 'out' && m.stock !== 0) return false;
      if (q && !m.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [menu, search, stockFilter]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-28 md:pb-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#0B252E]/10">
        <div>
          <p className="text-xs font-semibold text-[#0B8E9A]">
            Panel Admin Multi-Local · {activeBranch.name}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B252E] mt-0.5">
            Stock, QR de Mesas y Configuración
          </h1>
          <p className="text-xs sm:text-sm text-[#0B252E]/65 mt-1">
            {menu.length} productos · {lowStockCount} stock bajo en {activeBranch.shortName} ·{' '}
            {outStockCount} agotados
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Branch selector inside Admin */}
          <div className="inline-flex p-1 bg-[#0B252E] rounded-xl">
            {branches.map((branch) => {
              const selected = branch.id === activeBranch.id;
              return (
                <button
                  key={branch.id}
                  type="button"
                  onClick={() => selectBranch(branch.id)}
                  className={`min-h-[38px] px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                    selected ? 'bg-[#0B8E9A] text-white' : 'text-white/70 hover:text-white'
                  }`}
                >
                  <MapPin className="w-3.5 h-3.5 text-[#FDE047]" />
                  {branch.shortName}
                </button>
              );
            })}
          </div>

          <div className="inline-flex p-1 bg-[#EBF3F5] rounded-xl">
            {[
              { id: 'stock' as const, label: 'Stock y Carta', icon: Package },
              { id: 'qr' as const, label: 'QR de Mesas', icon: QrCode },
              { id: 'settings' as const, label: 'Negocio', icon: Settings },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`min-h-[38px] px-3.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    tab === item.id
                      ? 'bg-white text-[#0B252E] shadow-xs'
                      : 'text-[#0B252E]/65 hover:text-[#0B252E]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* TAB 1: REAL-TIME PER-BRANCH STOCK & SHARED PRICES */}
      {tab === 'stock' && (
        <div className="mt-6 space-y-5">
          <div className="rounded-2xl bg-[#E3F6F8] border border-[#0B8E9A]/20 px-4 py-3 text-xs text-[#0B252E] flex flex-wrap items-center justify-between gap-2">
            <span>
              Editando stock independiente de <strong>{activeBranch.name}</strong> · Los precios se
              sincronizan en ambos locales.
            </span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 p-1 bg-white border border-[#0B252E]/10 rounded-xl w-fit">
              {[
                { id: 'all' as const, label: `Todos (${menu.length})` },
                { id: 'low' as const, label: `Stock bajo (${lowStockCount})` },
                { id: 'out' as const, label: `Agotados (${outStockCount})` },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStockFilter(f.id)}
                  className={`min-h-[38px] px-3 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    stockFilter === f.id
                      ? 'bg-[#0B252E] text-white'
                      : 'text-[#0B252E]/70 hover:text-[#0B252E]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-[#0B252E]/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filtrar producto..."
                className="w-full min-h-[42px] pl-10 pr-4 rounded-xl border border-[#0B252E]/15 bg-white text-sm focus:outline-none focus:border-[#0B8E9A]"
              />
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-[#0B252E]/10 overflow-hidden">
            <div className="divide-y divide-[#0B252E]/8">
              {filteredItems.map((item) => {
                const cat = MENU_CATEGORIES.find((c) => c.id === item.categoryId);
                const isLow = item.stock > 0 && item.stock <= item.lowStockThreshold;
                const isOut = item.stock === 0;

                return (
                  <div
                    key={item.id}
                    className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[#F6FAFB]/60 transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <DishImage
                        src={item.image}
                        alt={item.name}
                        className="w-14 h-14 rounded-xl object-cover shrink-0 bg-[#E3F6F8]"
                      />
                      <div className="min-w-0">
                        <p className="text-xs text-[#0B252E]/55">
                          {cat?.name}
                          {isOut && (
                            <span className="text-[#D93E1E] font-bold">
                              {' '}
                              · Agotado en {activeBranch.shortName}
                            </span>
                          )}
                          {isLow && (
                            <span className="text-[#D97706] font-bold inline-flex items-center gap-1 ml-1">
                              · <AlertTriangle className="w-3 h-3 inline" /> Stock bajo
                            </span>
                          )}
                        </p>
                        <h3 className="text-sm font-bold text-[#0B252E] truncate">{item.name}</h3>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 md:justify-end">
                      {/* Shared Price Control */}
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs text-[#0B252E]/55 font-mono">S/</span>
                        <input
                          type="number"
                          step="0.5"
                          min="1"
                          aria-label={`Precio de ${item.name}`}
                          value={item.price}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            if (!Number.isNaN(val) && val > 0) {
                              updateMenuItem(item.id, { price: val });
                            }
                          }}
                          className="w-20 min-h-[38px] px-2.5 rounded-lg border border-[#0B252E]/15 font-mono text-xs font-bold text-[#0B252E] tabular-nums focus:outline-none focus:border-[#0B8E9A]"
                        />
                      </div>

                      {/* Real-time Per-Branch Stock Stepper */}
                      <div className="inline-flex items-center rounded-xl border border-[#0B252E]/15 bg-white">
                        <button
                          type="button"
                          onClick={() => adjustItemStock(item.id, -1)}
                          aria-label="Restar 1 al stock"
                          className="min-h-[38px] min-w-[38px] flex items-center justify-center text-[#0B252E] hover:bg-[#F6FAFB] rounded-l-xl cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <input
                          type="number"
                          min="0"
                          max="999"
                          aria-label={`Stock de ${item.name}`}
                          value={item.stock}
                          onChange={(e) => updateItemStock(item.id, Number(e.target.value) || 0)}
                          className={`w-14 text-center font-mono text-sm font-bold tabular-nums focus:outline-none ${
                            isOut
                              ? 'text-[#D93E1E]'
                              : isLow
                              ? 'text-[#D97706]'
                              : 'text-[#0B252E]'
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => adjustItemStock(item.id, 1)}
                          aria-label="Sumar 1 al stock"
                          className="min-h-[38px] min-w-[38px] flex items-center justify-center text-[#0B252E] hover:bg-[#F6FAFB] rounded-r-xl cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => adjustItemStock(item.id, 10)}
                        className="min-h-[38px] px-2.5 rounded-lg bg-[#E3F6F8] hover:bg-[#0B8E9A] hover:text-white text-[#0B8E9A] text-xs font-bold transition-colors cursor-pointer"
                      >
                        +10
                      </button>

                      <button
                        type="button"
                        onClick={() => updateItemStock(item.id, isOut ? 15 : 0)}
                        className={`min-h-[38px] px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                          isOut
                            ? 'bg-[#5C9E00] text-white hover:bg-[#4B8200]'
                            : 'bg-[#FFF0EC] text-[#D93E1E] hover:bg-[#D93E1E] hover:text-white'
                        }`}
                      >
                        {isOut ? 'Reponer' : 'Agotar'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: REAL PER-BRANCH TABLE QR CODES */}
      {tab === 'qr' && (
        <div className="mt-6 space-y-5">
          <div className="rounded-2xl bg-[#E3F6F8] border border-[#0B8E9A]/20 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0B252E]">
                Códigos QR de Mesas · {activeBranch.name}
              </h2>
              <p className="text-xs text-[#0B252E]/75 mt-1 leading-relaxed">
                Cada QR abre automáticamente la carta de <strong>{activeBranch.name}</strong> en la
                mesa correspondiente (<span className="font-mono">?local={activeBranch.id}&mesa=1</span> a{' '}
                <span className="font-mono">12</span>) en modalidad:{' '}
                <strong>
                  {activeBranch.tableOrderingMode === 'direct_kitchen'
                    ? 'Pedido Directo a Cocina'
                    : 'Solo Ver Carta Digital'}
                </strong>
                .
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {Array.from({ length: 12 }, (_, idx) => idx + 1).map((mesaNum) => (
              <div
                key={mesaNum}
                className="rounded-2xl bg-white border border-[#0B252E]/10 p-5 flex flex-col items-center text-center"
              >
                <img
                  src={IMAGES.businessLogo}
                  alt="El Trucha"
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-full object-cover border border-[#0B8E9A]/40 bg-[#05222B] mb-1.5"
                />
                <p className="text-xs font-semibold text-[#0B8E9A]">
                  El Trucha · {activeBranch.name}
                </p>
                <h3 className="font-display text-xl font-bold text-[#0B252E]">Mesa {mesaNum}</h3>
                <div
                  data-qr-box
                  className="my-4 w-40 h-40 rounded-xl bg-white p-1.5 border border-[#0B252E]/8 flex items-center justify-center overflow-hidden"
                >
                  {qrMap[mesaNum] ? (
                    <img
                      src={qrMap[mesaNum]}
                      alt={`Código QR ${activeBranch.name} Mesa ${mesaNum}`}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <QrCode className="w-10 h-10 text-[#0B252E]/25" />
                  )}
                </div>
                <div className="w-full flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => enterTableMode(mesaNum, activeBranch.id)}
                    className="flex-1 min-h-[40px] rounded-xl bg-[#0B252E] hover:bg-[#0D3D4A] text-white text-xs font-bold cursor-pointer"
                  >
                    Abrir Mesa
                  </button>
                  {qrMap[mesaNum] && (
                    <a
                      href={qrMap[mesaNum]}
                      download={`QR-El-Trucha-${activeBranch.id}-Mesa-${mesaNum}.png`}
                      aria-label={`Descargar QR Mesa ${mesaNum}`}
                      className="min-h-[40px] min-w-[40px] rounded-xl border border-[#0B252E]/15 hover:bg-[#F6FAFB] flex items-center justify-center text-[#0B252E]"
                    >
                      <Download className="w-4 h-4" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: PER-BRANCH SETTINGS + MASTER ADMIN PIN */}
      {tab === 'settings' && (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-2xl bg-white border border-[#0B252E]/10 p-6 space-y-5">
            <h2 className="font-display text-xl font-bold text-[#0B252E] flex items-center gap-2">
              <Sliders className="w-5 h-5 text-[#0B8E9A]" />
              Configuración · {activeBranch.name}
            </h2>

            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#0B252E] mb-1.5">
                    Nombre del local
                  </label>
                  <input
                    type="text"
                    value={activeBranch.name}
                    onChange={(e) => updateBranch(activeBranch.id, { name: e.target.value })}
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#0B252E]/15 text-sm focus:outline-none focus:border-[#0B8E9A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0B252E] mb-1.5">
                    Zona / Referencia
                  </label>
                  <input
                    type="text"
                    value={activeBranch.zone}
                    onChange={(e) => updateBranch(activeBranch.id, { zone: e.target.value })}
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#0B252E]/15 text-sm focus:outline-none focus:border-[#0B8E9A]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0B252E] mb-2">
                  Modalidad de atención en Mesa ({activeBranch.shortName})
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      updateBranch(activeBranch.id, { tableOrderingMode: 'direct_kitchen' })
                    }
                    className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                      activeBranch.tableOrderingMode === 'direct_kitchen'
                        ? 'border-[#0B8E9A] bg-[#E3F6F8]/60 text-[#0B252E]'
                        : 'border-[#0B252E]/12 bg-white text-[#0B252E]/70'
                    }`}
                  >
                    <p className="text-sm font-bold">Pedido Directo a Cocina</p>
                    <p className="text-xs mt-1 opacity-80">
                      El cliente escanea el QR, ordena rondas directo a cocina y el mozo cobra al
                      final.
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateBranch(activeBranch.id, { tableOrderingMode: 'view_only' })
                    }
                    className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                      activeBranch.tableOrderingMode === 'view_only'
                        ? 'border-[#0B8E9A] bg-[#E3F6F8]/60 text-[#0B252E]'
                        : 'border-[#0B252E]/12 bg-white text-[#0B252E]/70'
                    }`}
                  >
                    <p className="text-sm font-bold">Solo Ver Carta Digital</p>
                    <p className="text-xs mt-1 opacity-80">
                      El QR abre la carta con fotos y precios para pedir directamente al mozo.
                    </p>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#0B252E] mb-1.5">
                    WhatsApp del local (con código 51)
                  </label>
                  <input
                    type="text"
                    value={activeBranch.whatsappPhone}
                    onChange={(e) =>
                      updateBranch(activeBranch.id, { whatsappPhone: e.target.value })
                    }
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#0B252E]/15 font-mono text-sm focus:outline-none focus:border-[#0B8E9A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0B252E] mb-1.5">
                    Número Yape del local
                  </label>
                  <input
                    type="text"
                    value={activeBranch.yapeNumber}
                    onChange={(e) => updateBranch(activeBranch.id, { yapeNumber: e.target.value })}
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#0B252E]/15 font-mono text-sm focus:outline-none focus:border-[#0B8E9A]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0B252E] mb-1.5">
                  Titular de la cuenta Yape
                </label>
                <input
                  type="text"
                  value={activeBranch.yapeHolder}
                  onChange={(e) => updateBranch(activeBranch.id, { yapeHolder: e.target.value })}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#0B252E]/15 text-sm focus:outline-none focus:border-[#0B8E9A]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#0B252E] mb-1.5">
                    Costo de Delivery (S/)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={activeBranch.deliveryFee}
                    onChange={(e) =>
                      updateBranch(activeBranch.id, {
                        deliveryFee: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#0B252E]/15 font-mono text-sm focus:outline-none focus:border-[#0B8E9A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0B252E] mb-1.5">
                    Delivery gratis desde (S/)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="5"
                    value={activeBranch.freeDeliveryThreshold}
                    onChange={(e) =>
                      updateBranch(activeBranch.id, {
                        freeDeliveryThreshold: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#0B252E]/15 font-mono text-sm focus:outline-none focus:border-[#0B8E9A]"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-[#0B252E]/10 grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#0B252E] mb-1.5">
                    PIN Admin Maestro
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    value={settings.adminPin}
                    onChange={(e) => {
                      const clean = e.target.value.replace(/\D/g, '').slice(0, 4);
                      if (clean.length > 0) updateSettings({ adminPin: clean });
                    }}
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#0B252E]/15 font-mono text-base font-bold tracking-widest focus:outline-none focus:border-[#0B8E9A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0B252E] mb-1.5">
                    PIN Cocina ({activeBranch.shortName})
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    value={activeBranch.kitchenPin}
                    onChange={(e) => {
                      const clean = e.target.value.replace(/\D/g, '').slice(0, 4);
                      if (clean.length > 0) updateBranch(activeBranch.id, { kitchenPin: clean });
                    }}
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#0B252E]/15 font-mono text-base font-bold tracking-widest focus:outline-none focus:border-[#0B8E9A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0B252E] mb-1.5">
                    PIN Mozo ({activeBranch.shortName})
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    value={activeBranch.waiterPin}
                    onChange={(e) => {
                      const clean = e.target.value.replace(/\D/g, '').slice(0, 4);
                      if (clean.length > 0) updateBranch(activeBranch.id, { waiterPin: clean });
                    }}
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#0B252E]/15 font-mono text-base font-bold tracking-widest focus:outline-none focus:border-[#0B8E9A]"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl bg-[#0B252E] text-white p-6 space-y-3">
              <p className="text-xs font-semibold text-[#FDE047]">Arquitectura Multi-Local (2 Sedes)</p>
              <h3 className="font-display text-xl font-bold">
                Lista para conectar Supabase
              </h3>
              <p className="text-xs text-white/75 leading-relaxed">
                Cada local opera de forma independiente con su propio stock, mesas QR, cocina,
                mozos, Yape y WhatsApp, mientras tú controlas precios y reportes consolidados desde
                un solo panel maestro.
              </p>
              <button
                type="button"
                onClick={resetDemoData}
                className="mt-2 min-h-[44px] px-4 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Restaurar datos demo de 2 locales
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
