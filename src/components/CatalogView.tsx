import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Bike,
  Check,
  LayoutGrid,
  Plus,
  QrCode,
  Receipt,
  Search,
  UtensilsCrossed,
} from 'lucide-react';
import { IMAGES, MENU_CATEGORIES } from '../data/menuData';
import { STATUS_LABELS, useRestaurant } from '../store/RestaurantContext';
import { MenuCategoryId, MenuItem } from '../types';
import { DishDetailModal } from './DishDetailModal';
import { DishImage } from './DishImage';

interface CatalogViewProps {
  onOpenCart: (tab?: 'cart' | 'tab') => void;
  initialCategory?: 'all' | MenuCategoryId;
}

export const CatalogView: React.FC<CatalogViewProps> = ({
  onOpenCart,
  initialCategory = 'all',
}) => {
  const {
    profile,
    activeBranch,
    menu,
    session,
    cart,
    cartCount,
    cartSubtotal,
    addToCart,
    enterTableMode,
    getTableOpenOrders,
    getTableOpenTotal,
    orders,
  } = useRestaurant();

  const [selectedCategory, setSelectedCategory] = useState<'all' | MenuCategoryId>(initialCategory);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeDish, setActiveDish] = useState<MenuItem | null>(null);
  const [waiterChecklist, setWaiterChecklist] = useState<string[]>([]);
  const dishesAnchorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setSelectedCategory(initialCategory);
  }, [initialCategory]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of menu) {
      if (!item.active) continue;
      counts[item.categoryId] = (counts[item.categoryId] || 0) + 1;
    }
    return counts;
  }, [menu]);

  const totalActiveCount = useMemo(
    () => menu.filter((item) => item.active).length,
    [menu]
  );

  const selectedCategoryObj = useMemo(
    () => MENU_CATEGORIES.find((c) => c.id === selectedCategory),
    [selectedCategory]
  );

  const handleSelectCategory = (catId: 'all' | MenuCategoryId) => {
    setSelectedCategory(catId);
    if (catId !== 'all') {
      window.setTimeout(() => {
        dishesAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  };

  const isDelivery = session.mode === 'delivery';
  const isViewOnly = !isDelivery && activeBranch.tableOrderingMode === 'view_only';

  const tableOpenOrders = !isDelivery ? getTableOpenOrders(session.tableNumber) : [];
  const tableOpenTotal = !isDelivery ? getTableOpenTotal(session.tableNumber) : 0;

  const latestActiveDelivery = useMemo(
    () =>
      isDelivery
        ? orders.find(
            (o) =>
              session.activeOrderIds.includes(o.id) &&
              o.status !== 'paid' &&
              o.status !== 'cancelled'
          )
        : undefined,
    [isDelivery, orders, session.activeOrderIds]
  );

  const filteredMenu = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menu.filter((item) => {
      if (!item.active) return false;
      if (selectedCategory !== 'all' && item.categoryId !== selectedCategory) return false;
      if (q) {
        return (
          item.name.toLowerCase().includes(q) || item.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [menu, searchQuery, selectedCategory]);

  const getCartQtyForItem = (id: string) =>
    cart.filter((c) => c.menuItemId === id).reduce((s, c) => s + c.quantity, 0);

  const toggleWaiterCheck = (id: string) => {
    setWaiterChecklist((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 pb-32 md:pb-16">
      {/* Compact Mode Indicator + Search Bar (Strict isolation: Delivery has NO Mesa option) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {isDelivery ? (
            <div className="inline-flex items-center gap-2 min-h-[40px] px-3.5 rounded-xl bg-[#FFF3F0] border border-[#E85231]/25 text-[#D93E1E] text-xs font-bold">
              <Bike className="w-4 h-4" />
              <span>Delivery · {activeBranch.name}</span>
            </div>
          ) : (
            <>
              <div className="inline-flex items-center gap-2 min-h-[40px] px-3.5 rounded-xl bg-[#E3F6F8] border border-[#0B8E9A]/25 text-[#0B252E] text-xs font-bold">
                <QrCode className="w-4 h-4 text-[#0B8E9A]" />
                <span>
                  {activeBranch.shortName} · Mesa {session.tableNumber}
                </span>
              </div>

              {profile !== 'customer' && (
                <select
                  aria-label="Cambiar mesa"
                  value={session.tableNumber}
                  onChange={(e) => enterTableMode(Number(e.target.value))}
                  className="min-h-[40px] px-3 rounded-xl border border-[#0B252E]/12 bg-white text-xs font-bold text-[#0B252E] focus:outline-none focus:border-[#0B8E9A] cursor-pointer"
                >
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((num) => (
                    <option key={num} value={num}>
                      Mesa {num}
                    </option>
                  ))}
                </select>
              )}

              {!isViewOnly && tableOpenOrders.length > 0 && (
                <button
                  type="button"
                  onClick={() => onOpenCart('tab')}
                  className="min-h-[40px] px-3.5 rounded-xl bg-[#0B252E] text-white text-xs font-bold inline-flex items-center gap-2 hover:bg-[#0D3D4A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Receipt className="w-4 h-4 text-[#FDE047]" />
                  <span className="tabular-nums">Cuenta S/ {tableOpenTotal.toFixed(2)}</span>
                </button>
              )}
            </>
          )}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[#0B252E]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar plato o bebida..."
            className="w-full min-h-[42px] pl-10 pr-4 rounded-xl border border-[#0B252E]/12 bg-white text-sm text-[#0B252E] placeholder:text-[#0B252E]/45 focus:outline-none focus:border-[#0B8E9A]"
          />
        </div>
      </div>

      {/* View-Only Compact Notice */}
      {isViewOnly && (
        <div className="mt-4 rounded-2xl bg-[#FFF8EB] border border-[#F59E0B]/30 px-4 py-3 flex items-center justify-between gap-3">
          <p className="text-xs font-bold text-[#0B252E] flex items-center gap-2">
            <UtensilsCrossed className="w-4 h-4 text-[#D97706] shrink-0" />
            Carta digital Mesa {session.tableNumber} · Pide a tu mozo
          </p>
          {waiterChecklist.length > 0 && (
            <span className="text-xs font-bold text-[#0B8E9A] whitespace-nowrap">
              {waiterChecklist.length} anotados
            </span>
          )}
        </div>
      )}

      {/* Active Delivery Live Tracker */}
      {latestActiveDelivery && (
        <div className="mt-4 rounded-2xl bg-[#0B252E] text-white px-4 py-3.5 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] text-[#FDE047] font-semibold">
              Delivery #{latestActiveDelivery.code}
            </p>
            <p className="text-sm font-bold">{STATUS_LABELS[latestActiveDelivery.status]}</p>
          </div>
          <button
            type="button"
            onClick={() => onOpenCart('cart')}
            className="min-h-[38px] px-3.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer"
          >
            Ver
          </button>
        </div>
      )}

      {/* Visual Square Photo Category Grid ("Cuadritos en Fotos") */}
      <section aria-label="Categorías de la carta" className="mt-5">
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5 sm:gap-3.5">
          {/* Tile 0: Toda la Carta */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={() => handleSelectCategory('all')}
            className={`group relative aspect-square rounded-2xl overflow-hidden text-left cursor-pointer transition-all ${
              selectedCategory === 'all'
                ? 'ring-[3px] ring-[#0B8E9A] ring-offset-2 ring-offset-[#F6FAFB] shadow-lg'
                : 'border border-[#0B252E]/10 hover:shadow-md'
            }`}
          >
            <DishImage
              src={IMAGES.heroCeviche}
              alt="Toda la carta"
              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
            />
            <div
              className={`absolute inset-0 transition-colors ${
                selectedCategory === 'all'
                  ? 'bg-gradient-to-t from-[#062129]/95 via-[#0B8E9A]/45 to-[#062129]/25'
                  : 'bg-gradient-to-t from-[#04141A]/90 via-[#04141A]/35 to-transparent'
              }`}
            />
            {selectedCategory === 'all' && (
              <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#0B8E9A] text-white flex items-center justify-center shadow-md">
                <Check className="w-3.5 h-3.5" />
              </span>
            )}
            <span className="absolute top-2 left-2 w-6 h-6 rounded-lg bg-white/15 backdrop-blur-sm text-[#FDE047] flex items-center justify-center">
              <LayoutGrid className="w-3.5 h-3.5" />
            </span>
            <div className="absolute inset-x-0 bottom-0 p-2.5 sm:p-3">
              <p className="font-display text-xs sm:text-sm font-extrabold text-white leading-tight">
                Todos
              </p>
              <p className="font-mono text-[10px] text-[#FDE047] font-semibold tabular-nums mt-0.5">
                {totalActiveCount} platos
              </p>
            </div>
          </motion.button>

          {/* Tiles 1–9: Each Category with Distinct Full-Bleed Dish Photography */}
          {MENU_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            const count = categoryCounts[cat.id] || 0;
            return (
              <motion.button
                key={cat.id}
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => handleSelectCategory(cat.id)}
                className={`group relative aspect-square rounded-2xl overflow-hidden text-left cursor-pointer transition-all ${
                  active
                    ? 'ring-[3px] ring-[#0B8E9A] ring-offset-2 ring-offset-[#F6FAFB] shadow-lg'
                    : 'border border-[#0B252E]/10 hover:shadow-md'
                }`}
              >
                <DishImage
                  src={cat.image}
                  alt={cat.name}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                />
                <div
                  className={`absolute inset-0 transition-colors ${
                    active
                      ? 'bg-gradient-to-t from-[#04141A]/95 via-[#0B8E9A]/35 to-transparent'
                      : 'bg-gradient-to-t from-[#04141A]/90 via-[#04141A]/25 to-transparent'
                  }`}
                />
                {active && (
                  <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#0B8E9A] text-white flex items-center justify-center shadow-md">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                )}
                <div className="absolute inset-x-0 bottom-0 p-2.5 sm:p-3">
                  <p className="font-display text-xs sm:text-sm font-extrabold text-white leading-tight drop-shadow-xs">
                    {cat.shortName}
                  </p>
                  <p className="font-mono text-[10px] text-white/80 font-medium tabular-nums mt-0.5">
                    {count} {count === 1 ? 'opción' : 'opciones'}
                  </p>
                </div>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* Active Category Section Header */}
      <div
        ref={dishesAnchorRef}
        className="mt-6 scroll-mt-20 flex items-center justify-between gap-3"
      >
        <div>
          <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#0B252E] leading-tight">
            {selectedCategoryObj ? selectedCategoryObj.name : 'Toda la Carta'}
          </h2>
          <p className="text-xs text-[#0B252E]/60 mt-0.5">
            {filteredMenu.length} {filteredMenu.length === 1 ? 'plato disponible' : 'platos disponibles'}
          </p>
        </div>
        {selectedCategory !== 'all' && (
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className="min-h-[36px] px-3 rounded-xl bg-white border border-[#0B252E]/12 hover:border-[#0B8E9A] text-xs font-bold text-[#0B252E] transition-colors cursor-pointer whitespace-nowrap"
          >
            Ver todos
          </button>
        )}
      </div>

      {/* Visual-First Product Grid */}
      {filteredMenu.length === 0 ? (
        <div className="mt-10 rounded-2xl bg-white border border-[#0B252E]/10 p-10 text-center">
          <p className="font-display text-lg font-bold text-[#0B252E]">Sin resultados</p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('all');
            }}
            className="mt-2 text-xs font-bold text-[#0B8E9A] hover:underline cursor-pointer"
          >
            Ver toda la carta
          </button>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-5">
          {filteredMenu.map((item) => {
            const inCartQty = getCartQtyForItem(item.id);
            const isOutOfStock = item.stock <= 0;
            const isLowStock = item.stock > 0 && item.stock <= item.lowStockThreshold;
            const isWaiterChecked = waiterChecklist.includes(item.id);

            return (
              <motion.article
                key={item.id}
                layout="position"
                className={`group rounded-2xl bg-white border border-[#0B252E]/8 overflow-hidden flex flex-col transition-all ${
                  isOutOfStock ? 'opacity-65' : 'hover:shadow-lg hover:-translate-y-0.5'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActiveDish(item)}
                  className="relative aspect-[4/3] w-full overflow-hidden bg-[#E3F6F8] text-left cursor-pointer"
                >
                  <DishImage
                    src={item.image}
                    alt={item.name}
                    className={`w-full h-full object-cover transition-transform duration-300 ${
                      isOutOfStock ? 'grayscale' : 'group-hover:scale-105'
                    }`}
                  />
                  {isOutOfStock && (
                    <div className="absolute inset-0 bg-[#062129]/65 flex items-center justify-center">
                      <span className="font-display text-sm font-bold text-white">Agotado</span>
                    </div>
                  )}
                </button>

                <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <button
                      type="button"
                      onClick={() => setActiveDish(item)}
                      className="text-left block cursor-pointer"
                    >
                      <h3 className="font-display text-sm sm:text-base font-bold text-[#0B252E] leading-snug group-hover:text-[#0B8E9A] transition-colors">
                        {item.name}
                      </h3>
                    </button>

                    <p className="text-[11px] sm:text-xs text-[#0B252E]/65 mt-1 line-clamp-1">
                      {item.description}
                    </p>

                    {isLowStock && (
                      <p className="text-[11px] font-bold text-[#D93E1E] mt-1">
                        Quedan {item.stock}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm sm:text-base font-bold text-[#0B252E] tabular-nums">
                      S/ {item.price.toFixed(2)}
                    </span>

                    {isViewOnly ? (
                      <button
                        type="button"
                        disabled={isOutOfStock}
                        onClick={() => toggleWaiterCheck(item.id)}
                        aria-label={`Anotar ${item.name}`}
                        className={`min-h-[38px] min-w-[38px] px-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                          isWaiterChecked
                            ? 'bg-[#0B8E9A] text-white'
                            : 'bg-[#F2F7F8] hover:bg-[#E3F6F8] text-[#0B252E]'
                        }`}
                      >
                        {isWaiterChecked ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isOutOfStock}
                        onClick={() => {
                          if (item.supportsSpiciness) {
                            setActiveDish(item);
                          } else {
                            addToCart(item, 1);
                          }
                        }}
                        aria-label={`Agregar ${item.name}`}
                        className={`min-h-[38px] px-3 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                          isOutOfStock
                            ? 'bg-[#0B252E]/10 text-[#0B252E]/40 cursor-not-allowed'
                            : inCartQty > 0
                            ? 'bg-[#0B8E9A] hover:bg-[#087680] text-white cursor-pointer'
                            : 'bg-[#E85231] hover:bg-[#D93E1E] text-white cursor-pointer'
                        }`}
                      >
                        <Plus className="w-4 h-4" />
                        {inCartQty > 0 && <span className="font-mono">{inCartQty}</span>}
                      </button>
                    )}
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      {/* Floating Cart Bar */}
      {!isViewOnly && cartCount > 0 && (
        <div className="fixed bottom-20 md:bottom-6 inset-x-4 md:left-auto md:right-6 md:w-[360px] z-30">
          <motion.button
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            type="button"
            onClick={() => onOpenCart('cart')}
            className="w-full min-h-[54px] px-5 rounded-2xl bg-[#0B252E] hover:bg-[#0D3D4A] text-white shadow-2xl shadow-[#0B252E]/30 flex items-center justify-between gap-4 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-xl bg-[#E85231] text-white font-mono text-sm font-bold flex items-center justify-center tabular-nums">
                {cartCount}
              </span>
              <span className="text-sm font-bold">
                {isDelivery ? 'Ver Canasta' : `Pedir · Mesa ${session.tableNumber}`}
              </span>
            </div>
            <span className="font-mono text-base font-bold text-[#FDE047] tabular-nums whitespace-nowrap">
              S/ {cartSubtotal.toFixed(2)}
            </span>
          </motion.button>
        </div>
      )}

      <DishDetailModal
        item={activeDish}
        onClose={() => setActiveDish(null)}
        onAdd={addToCart}
        isViewOnly={isViewOnly}
      />
    </div>
  );
};
