import React, { useCallback, useRef, useState } from 'react';
import {
  BarChart3,
  Bell,
  BellRing,
  BookOpen,
  ChefHat,
  Home,
  LogOut,
  MapPin,
  Package,
  ShoppingBag,
  UtensilsCrossed,
} from 'lucide-react';
import { AdminView } from './components/AdminView';
import { CartDrawer } from './components/CartDrawer';
import { CatalogView } from './components/CatalogView';
import { EntryPortalScreen } from './components/EntryPortalScreen';
import { KitchenView } from './components/KitchenView';
import { LiveToastBanner, NotificationDrawer } from './components/NotificationCenter';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { ReportsView } from './components/ReportsView';
import { StaffPinModal } from './components/StaffPinModal';
import { TablesWaiterView } from './components/TablesWaiterView';
import { ThemeToggleButton } from './components/ThemeToggleButton';
import { WaiterView } from './components/WaiterView';
import { IMAGES } from './data/menuData';
import { RestaurantProvider, useRestaurant } from './store/RestaurantContext';
import { AppView } from './types';

const ADMIN_NAV: { id: AppView; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'kitchen', label: 'Cocina', icon: ChefHat },
  { id: 'tables', label: 'Mesas', icon: UtensilsCrossed },
  { id: 'reports', label: 'Reportes', icon: BarChart3 },
  { id: 'admin', label: 'Admin', icon: Package },
];

const KITCHEN_NAV: { id: AppView; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'kitchen', label: 'Comandas', icon: ChefHat },
];

const WAITER_NAV: { id: AppView; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'waiter', label: 'Alertas', icon: BellRing },
  { id: 'catalog', label: 'Pedir', icon: BookOpen },
];

const AppShell: React.FC = () => {
  const {
    branches,
    activeBranch,
    selectBranch,
    profile,
    logoutStaff,
    view,
    setView,
    cartCount,
    unreadCount,
    orders,
    tables,
    settings,
    getTableOpenTotal,
    session,
  } = useRestaurant();

  const [cartOpen, setCartOpen] = useState(false);
  const [cartInitialTab, setCartInitialTab] = useState<'cart' | 'tab'>('cart');
  const [notifOpen, setNotifOpen] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [hasSeenSplash, setHasSeenSplash] = useState(false);

  // Secret 3-click gesture on the El Trucha logo to open Staff PIN modal
  const logoTapsRef = useRef<number[]>([]);
  const handleLogoTap = useCallback(() => {
    const now = Date.now();
    const recent = logoTapsRef.current.filter((ts) => now - ts < 1200);
    recent.push(now);
    if (recent.length >= 3) {
      logoTapsRef.current = [];
      setPinOpen(true);
    } else {
      logoTapsRef.current = recent;
    }
  }, []);

  const activeKitchenCount = orders.filter(
    (o) => o.status === 'pending' || o.status === 'preparing'
  ).length;

  const waiterUrgentCount =
    orders.filter((o) => o.channel === 'table' && o.status === 'ready').length +
    tables.filter((t) => t.billRequested && getTableOpenTotal(t.tableNumber) > 0).length;

  const openCart = (tab: 'cart' | 'tab' = 'cart') => {
    setCartInitialTab(tab);
    setCartOpen(true);
  };

  const isStaff = profile !== 'customer';
  const showFullPortal = !isStaff && view === 'portal';

  const staffNav =
    profile === 'admin' ? ADMIN_NAV : profile === 'waiter' ? WAITER_NAV : KITCHEN_NAV;

  const brandTitle =
    profile === 'admin'
      ? 'El Trucha · Admin'
      : profile === 'kitchen'
      ? `Cocina · ${activeBranch.shortName}`
      : profile === 'waiter'
      ? `Mozo · ${activeBranch.shortName}`
      : 'El Trucha';

  // Full-screen cinematic entry portal gates access until Delivery or Mesa QR is selected
  if (showFullPortal) {
    return (
      <>
        <EntryPortalScreen
          skipSplash={hasSeenSplash}
          onSplashComplete={() => setHasSeenSplash(true)}
          onLogoTap={handleLogoTap}
        />
        <OfflineIndicator />
        <StaffPinModal open={pinOpen} onClose={() => setPinOpen(false)} />
      </>
    );
  }

  return (
    <div className="app-shell min-h-screen flex flex-col bg-[#F6FAFB] text-[#0B252E] transition-colors duration-200">
      {/* Clean 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 h-[54px] md:h-16 bg-white/95 backdrop-blur-md border-b border-[#0B252E]/10">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark with official logo (3 rapid clicks opens Staff PIN) */}
          <button
            type="button"
            onClick={handleLogoTap}
            className="inline-flex items-center gap-2.5 font-display text-xl font-extrabold tracking-tight text-[#0B252E] hover:text-[#0B8E9A] transition-colors whitespace-nowrap shrink-0 cursor-pointer select-none"
          >
            <img
              src={IMAGES.businessLogo}
              alt="El Trucha"
              referrerPolicy="no-referrer"
              className="w-9 h-9 md:w-10 md:h-10 rounded-full object-cover border border-[#0B8E9A]/40 bg-[#05222B] shadow-xs shrink-0"
            />
            <span>{brandTitle}</span>
          </button>

          {/* Zone 2: Navigation Links (Delivery never shows Mesa option) */}
          {!isStaff ? (
            <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-[#0B252E]/70">
              <button
                type="button"
                onClick={() => setView('portal')}
                className="py-1 border-b-2 border-transparent hover:text-[#0B252E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Inicio
              </button>
              <button
                type="button"
                onClick={() => setView('catalog')}
                className="py-1 border-b-2 border-[#0B8E9A] text-[#0B252E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {session.mode === 'delivery'
                  ? `Delivery · ${activeBranch.shortName}`
                  : `${activeBranch.shortName} · Mesa ${session.tableNumber}`}
              </button>
            </nav>
          ) : (
            <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-[#0B252E]/70">
              {staffNav.map((item) => {
                const active = view === item.id;
                const badgeCount =
                  item.id === 'kitchen'
                    ? activeKitchenCount
                    : item.id === 'waiter'
                    ? waiterUrgentCount
                    : 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setView(item.id)}
                    className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'border-[#0B8E9A] text-[#0B252E]'
                        : 'border-transparent hover:text-[#0B252E]'
                    }`}
                  >
                    {item.label}
                    {badgeCount > 0 && (
                      <span className="ml-1.5 font-mono text-xs text-[#E85231] tabular-nums">
                        ({badgeCount})
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          )}

          {/* Zone 3: Contextual Primary Actions (No visible Admin button) */}
          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggleButton variant="header" />
            {isStaff && (
              <button
                type="button"
                onClick={() => setNotifOpen(true)}
                aria-label="Notificaciones"
                className="relative min-h-[42px] min-w-[42px] rounded-xl flex items-center justify-center text-[#0B252E]/75 hover:bg-[#F2F7F8] transition-colors cursor-pointer"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E85231] text-white font-mono text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
            )}

            {!isStaff ? (
              <>
                <div className="hidden sm:block">
                  <PWAInstallButton variant="compact" />
                </div>
                <button
                  type="button"
                  onClick={() => openCart('cart')}
                  className="min-h-[42px] px-4 rounded-xl bg-[#0B8E9A] hover:bg-[#087680] text-white text-xs font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Canasta</span>
                  {cartCount > 0 && (
                    <span className="font-mono text-xs text-[#FDE047] tabular-nums">
                      ({cartCount})
                    </span>
                  )}
                </button>
              </>
            ) : (
              <>
                {profile === 'admin' && (
                  <div className="hidden lg:inline-flex items-center p-1 rounded-xl bg-[#EBF3F5] border border-[#0B252E]/10">
                    {branches.map((branch) => {
                      const active = branch.id === activeBranch.id;
                      return (
                        <button
                          key={branch.id}
                          type="button"
                          onClick={() => selectBranch(branch.id)}
                          className={`min-h-[34px] px-2.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer ${
                            active
                              ? 'bg-[#0B8E9A] text-white shadow-xs'
                              : 'text-[#0B252E]/65 hover:text-[#0B252E]'
                          }`}
                        >
                          <MapPin className="w-3 h-3" />
                          {branch.shortName}
                        </button>
                      );
                    })}
                  </div>
                )}
                {profile === 'waiter' && view === 'catalog' && cartCount > 0 && (
                  <button
                    type="button"
                    onClick={() => openCart('cart')}
                    className="min-h-[42px] px-3.5 rounded-xl bg-[#0B8E9A] hover:bg-[#087680] text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span className="font-mono">({cartCount})</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen(false);
                    logoutStaff();
                  }}
                  className="min-h-[42px] px-4 rounded-xl bg-[#0B252E] hover:bg-[#0D3D4A] text-white text-xs font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogOut className="w-4 h-4 text-[#FDE047]" />
                  <span>Salir</span>
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Mobile/Tablet Admin Branch Bar */}
      {profile === 'admin' && (
        <div className="lg:hidden bg-[#062129] text-white px-4 py-2 flex items-center justify-between gap-3">
          <span className="text-[11px] font-semibold text-[#7CE4EE] inline-flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#FDE047]" />
            Local activo:
          </span>
          <div className="inline-flex p-0.5 rounded-xl bg-white/10">
            {branches.map((branch) => {
              const active = branch.id === activeBranch.id;
              return (
                <button
                  key={branch.id}
                  type="button"
                  onClick={() => selectBranch(branch.id)}
                  className={`min-h-[32px] px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    active ? 'bg-[#0B8E9A] text-white' : 'text-white/75 hover:text-white'
                  }`}
                >
                  {branch.shortName}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">
        {!isStaff && view === 'catalog' && <CatalogView onOpenCart={openCart} />}
        {profile === 'kitchen' && <KitchenView />}
        {profile === 'waiter' && view === 'waiter' && <WaiterView />}
        {profile === 'waiter' && view === 'catalog' && <CatalogView onOpenCart={openCart} />}
        {profile === 'admin' && view === 'kitchen' && <KitchenView />}
        {profile === 'admin' && view === 'tables' && <TablesWaiterView />}
        {profile === 'admin' && view === 'reports' && <ReportsView />}
        {profile === 'admin' && view === 'admin' && <AdminView />}
        {profile === 'admin' && view === 'catalog' && <CatalogView onOpenCart={openCart} />}
      </main>

      {/* Minimal Desktop Footer */}
      <footer className="hidden md:block border-t border-[#0B252E]/10 bg-white">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 py-5 flex items-center justify-between gap-6 text-xs text-[#0B252E]/65">
          <div>
            <span className="font-display font-bold text-[#0B252E] text-sm">
              Cevichería {settings.businessName}
            </span>
            <span className="mx-2">·</span>
            <span>
              {activeBranch.name} · {settings.city}
            </span>
          </div>
          <div className="flex items-center gap-3">
            {!isStaff && <PWAInstallButton variant="compact" />}
          </div>
        </div>
      </footer>

      {/* Mobile Native Bottom Tab Bar (No visible Admin button for customers) */}
      <nav
        aria-label="Navegación móvil"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#0B252E]/10 pb-safe"
      >
        {!isStaff ? (
          <div className="grid grid-cols-3 h-16 items-center">
            <button
              type="button"
              onClick={() => setView('portal')}
              className="min-h-[48px] flex flex-col items-center justify-center gap-1 text-[#0B252E]/55 cursor-pointer"
            >
              <Home className="w-5 h-5" />
              <span className="text-[10px] font-bold">Inicio</span>
            </button>

            <button
              type="button"
              onClick={() => setView('catalog')}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-1 cursor-pointer ${
                view === 'catalog' ? 'text-[#0B8E9A]' : 'text-[#0B252E]/55'
              }`}
            >
              <BookOpen className="w-5 h-5" />
              <span className="text-[10px] font-bold">Carta</span>
            </button>

            <button
              type="button"
              onClick={() => openCart('cart')}
              className="relative min-h-[48px] flex flex-col items-center justify-center gap-1 text-[#0B252E]/75 cursor-pointer"
            >
              <div className="relative">
                <ShoppingBag className="w-5 h-5" />
                {cartCount > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#E85231] text-white font-mono text-[9px] font-bold flex items-center justify-center tabular-nums">
                    {cartCount}
                  </span>
                )}
              </div>
              <span className="text-[10px] font-bold">Canasta</span>
            </button>
          </div>
        ) : (
          <div
            className={`grid h-16 items-center ${
              profile === 'admin'
                ? 'grid-cols-5'
                : profile === 'waiter'
                ? 'grid-cols-3'
                : 'grid-cols-2'
            }`}
          >
            {staffNav.map((item) => {
              const Icon = item.icon;
              const active = view === item.id;
              const badgeCount =
                item.id === 'kitchen'
                  ? activeKitchenCount
                  : item.id === 'waiter'
                  ? waiterUrgentCount
                  : 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
                  className={`relative min-h-[48px] flex flex-col items-center justify-center gap-1 cursor-pointer ${
                    active ? 'text-[#0B8E9A]' : 'text-[#0B252E]/55'
                  }`}
                >
                  <div className="relative">
                    <Icon className="w-5 h-5" />
                    {badgeCount > 0 && (
                      <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#E85231] text-white font-mono text-[9px] font-bold flex items-center justify-center tabular-nums">
                        {badgeCount}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] font-bold whitespace-nowrap">{item.label}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                setNotifOpen(false);
                logoutStaff();
              }}
              className="min-h-[48px] flex flex-col items-center justify-center gap-1 text-[#D93E1E] cursor-pointer"
            >
              <LogOut className="w-5 h-5" />
              <span className="text-[10px] font-bold">Salir</span>
            </button>
          </div>
        )}
      </nav>

      {/* Modals, Drawers & Live Alerts (Notifications restricted strictly to Staff profiles) */}
      {isStaff && <LiveToastBanner />}
      <OfflineIndicator />
      {isStaff && <NotificationDrawer open={notifOpen} onClose={() => setNotifOpen(false)} />}
      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        initialTab={cartInitialTab}
      />
      <StaffPinModal open={pinOpen} onClose={() => setPinOpen(false)} />
    </div>
  );
};

export default function App() {
  return (
    <RestaurantProvider>
      <AppShell />
    </RestaurantProvider>
  );
}
