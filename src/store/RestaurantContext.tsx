import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  createInitialDemoOrders,
  INITIAL_MENU_ITEMS,
  INITIAL_SETTINGS,
  INITIAL_TABLES,
} from '../data/menuData';
import {
  ActiveCustomerSession,
  AppNotification,
  AppView,
  CartItem,
  DeliveryCustomerInfo,
  MenuItem,
  Order,
  OrderStatus,
  PaymentMethod,
  RestaurantSettings,
  SpicinessLevel,
  TableState,
  UserProfile,
} from '../types';
import { playChime } from '../utils/sound';

const STORAGE_KEY = 'el_trucha_pwa_state_v1';
const BROADCAST_CHANNEL = 'el_trucha_live_sync_v1';

interface PersistedState {
  menu: MenuItem[];
  orders: Order[];
  tables: TableState[];
  notifications: AppNotification[];
  settings: RestaurantSettings;
  orderCounter: number;
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      if (parsed && Array.isArray(parsed.menu) && parsed.menu.length > 0) {
        return {
          ...parsed,
          settings: {
            ...INITIAL_SETTINGS,
            ...parsed.settings,
          },
        };
      }
    }
  } catch {
    // fallback to seed
  }
  return createSeedState();
}

function createSeedState(): PersistedState {
  const initialNotifications: AppNotification[] = [
    {
      id: 'notif-seed-1',
      title: 'Nuevo pedido Delivery #TR-106',
      message: 'Valeria Rojas pidió Cevicausa y Chicharrón de Trucha (Yape confirmado).',
      audience: 'kitchen',
      type: 'order',
      orderId: 'ord-demo-106',
      createdAt: new Date(Date.now() - 3 * 60 * 1000).toISOString(),
      read: false,
    },
    {
      id: 'notif-seed-2',
      title: 'Mesa 5 solicitó la cuenta',
      message: 'Cuenta abierta por S/ 80.00 lista para cobro en salón.',
      audience: 'admin',
      type: 'bill',
      tableNumber: 5,
      createdAt: new Date(Date.now() - 4 * 60 * 1000).toISOString(),
      read: false,
    },
  ];
  return {
    menu: INITIAL_MENU_ITEMS,
    orders: createInitialDemoOrders(),
    tables: INITIAL_TABLES,
    notifications: initialNotifications,
    settings: INITIAL_SETTINGS,
    orderCounter: 108,
  };
}

export const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Recibido en cocina',
  preparing: 'Preparando ahora',
  ready: 'Listo para entregar',
  on_the_way: 'En camino',
  delivered: 'Servido / Entregado',
  paid: 'Cobrado y cerrado',
  cancelled: 'Cancelado',
};

interface RestaurantContextValue {
  profile: UserProfile;
  loginWithPin: (pin: string) => UserProfile | null;
  logoutStaff: () => void;
  view: AppView;
  setView: (view: AppView) => void;
  session: ActiveCustomerSession;
  enterDeliveryMode: () => void;
  enterTableMode: (tableNumber: number) => void;
  menu: MenuItem[];
  orders: Order[];
  tables: TableState[];
  notifications: AppNotification[];
  unreadCount: number;
  activeToast: AppNotification | null;
  dismissToast: () => void;
  settings: RestaurantSettings;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  addToCart: (item: MenuItem, quantity?: number, spiciness?: SpicinessLevel, notes?: string) => void;
  updateCartQty: (cartKey: string, delta: number) => void;
  removeFromCart: (cartKey: string) => void;
  clearCart: () => void;
  placeDeliveryOrder: (customer: DeliveryCustomerInfo, paymentMethod: PaymentMethod) => Order | null;
  placeTableOrder: (tableNumber: number, guestName?: string) => Order | null;
  requestTableBill: (tableNumber: number) => void;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  closeTableAccount: (tableNumber: number, paymentMethod: PaymentMethod) => void;
  markDeliveryPaid: (orderId: string, paymentMethod: PaymentMethod) => void;
  updateItemStock: (itemId: string, stock: number) => void;
  adjustItemStock: (itemId: string, delta: number) => void;
  updateMenuItem: (itemId: string, patch: Partial<MenuItem>) => void;
  updateSettings: (patch: Partial<RestaurantSettings>) => void;
  markAllNotificationsRead: () => void;
  markNotificationRead: (id: string) => void;
  simulateIncomingOrder: () => void;
  resetDemoData: () => void;
  getTableOpenOrders: (tableNumber: number) => Order[];
  getTableOpenTotal: (tableNumber: number) => number;
}

const RestaurantContext = createContext<RestaurantContextValue | null>(null);

export const RestaurantProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [profile, setProfile] = useState<UserProfile>('customer');
  const [view, setView] = useState<AppView>('portal');
  const [session, setSession] = useState<ActiveCustomerSession>({
    mode: 'delivery',
    tableNumber: 1,
    activeOrderIds: [],
  });
  const [cart, setCart] = useState<CartItem[]>([]);
  const [activeToast, setActiveToast] = useState<AppNotification | null>(null);

  const channelRef = useRef<BroadcastChannel | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Parse URL params for direct QR table scan (e.g. ?mesa=4) or PWA shortcut (?mode=delivery)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const mesaParam = params.get('mesa');
    const modeParam = params.get('mode');
    if (mesaParam) {
      const tableNum = parseInt(mesaParam, 10);
      if (!Number.isNaN(tableNum) && tableNum >= 1 && tableNum <= 12) {
        setSession((prev) => ({ ...prev, mode: 'table', tableNumber: tableNum }));
        setView('catalog');
      }
    } else if (modeParam === 'delivery') {
      setSession((prev) => ({ ...prev, mode: 'delivery' }));
      setView('catalog');
    }
  }, []);

  // BroadcastChannel for live multi-tab synchronization
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel(BROADCAST_CHANNEL);
    channelRef.current = ch;
    ch.onmessage = (event) => {
      if (event.data && event.data.type === 'STATE_SYNC') {
        setState(event.data.payload as PersistedState);
      }
    };
    return () => {
      ch.close();
      channelRef.current = null;
    };
  }, []);

  const persistAndBroadcast = useCallback((next: PersistedState) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore quota
    }
    channelRef.current?.postMessage({ type: 'STATE_SYNC', payload: next });
  }, []);

  const showToast = useCallback((notif: AppNotification) => {
    setActiveToast(notif);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setActiveToast(null);
    }, 5200);
  }, []);

  const commitState = useCallback(
    (updater: (prev: PersistedState) => PersistedState, newToast?: AppNotification, chime?: 'new_order' | 'status' | 'bill') => {
      setState((prev) => {
        const next = updater(prev);
        persistAndBroadcast(next);
        if (chime && next.settings.soundEnabled) {
          playChime(chime);
        }
        return next;
      });
      if (newToast) {
        showToast(newToast);
      }
    },
    [persistAndBroadcast, showToast]
  );

  const dismissToast = useCallback(() => {
    setActiveToast(null);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
  }, []);

  const loginWithPin = useCallback(
    (pin: string): UserProfile | null => {
      const clean = pin.trim();
      if (clean === state.settings.adminPin) {
        setProfile('admin');
        setView('admin');
        return 'admin';
      }
      if (clean === state.settings.kitchenPin) {
        setProfile('kitchen');
        setView('kitchen');
        return 'kitchen';
      }
      if (clean === state.settings.waiterPin) {
        setProfile('waiter');
        setView('waiter');
        return 'waiter';
      }
      return null;
    },
    [state.settings.adminPin, state.settings.kitchenPin, state.settings.waiterPin]
  );

  const logoutStaff = useCallback(() => {
    setProfile('customer');
    setView('portal');
  }, []);

  const enterDeliveryMode = useCallback(() => {
    setSession((prev) => ({ ...prev, mode: 'delivery' }));
    setView('catalog');
  }, []);

  const enterTableMode = useCallback((tableNumber: number) => {
    setSession((prev) => ({ ...prev, mode: 'table', tableNumber }));
    setView('catalog');
  }, []);

  const addToCart = useCallback(
    (item: MenuItem, quantity = 1, spiciness?: SpicinessLevel, notes?: string) => {
      if (item.stock <= 0) return;
      const normalizedNotes = notes?.trim() || '';
      const key = `${item.id}__${spiciness || 'none'}__${normalizedNotes}`;
      setCart((prev) => {
        const existing = prev.find((c) => c.cartKey === key);
        const currentTotalForItem = prev
          .filter((c) => c.menuItemId === item.id)
          .reduce((acc, c) => acc + c.quantity, 0);
        const allowedAdd = Math.max(0, item.stock - currentTotalForItem);
        const actualAdd = Math.min(quantity, allowedAdd);
        if (actualAdd <= 0) return prev;
        if (existing) {
          return prev.map((c) =>
            c.cartKey === key ? { ...c, quantity: c.quantity + actualAdd } : c
          );
        }
        return [
          ...prev,
          {
            cartKey: key,
            menuItemId: item.id,
            name: item.name,
            price: item.price,
            quantity: actualAdd,
            spiciness,
            notes: normalizedNotes || undefined,
            image: item.image,
          },
        ];
      });
    },
    []
  );

  const updateCartQty = useCallback(
    (cartKey: string, delta: number) => {
      setCart((prev) => {
        const target = prev.find((c) => c.cartKey === cartKey);
        if (!target) return prev;
        const menuItem = state.menu.find((m) => m.id === target.menuItemId);
        const maxStock = menuItem ? menuItem.stock : 99;
        const otherQty = prev
          .filter((c) => c.menuItemId === target.menuItemId && c.cartKey !== cartKey)
          .reduce((acc, c) => acc + c.quantity, 0);

        const nextQty = target.quantity + delta;
        if (nextQty <= 0) {
          return prev.filter((c) => c.cartKey !== cartKey);
        }
        if (otherQty + nextQty > maxStock) {
          return prev;
        }
        return prev.map((c) => (c.cartKey === cartKey ? { ...c, quantity: nextQty } : c));
      });
    },
    [state.menu]
  );

  const removeFromCart = useCallback((cartKey: string) => {
    setCart((prev) => prev.filter((c) => c.cartKey !== cartKey));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);
  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );

  const placeDeliveryOrder = useCallback(
    (customer: DeliveryCustomerInfo, paymentMethod: PaymentMethod): Order | null => {
      if (cart.length === 0) return null;
      const nowIso = new Date().toISOString();
      const subtotal = Number(cart.reduce((sum, i) => sum + i.price * i.quantity, 0).toFixed(2));
      const deliveryFee =
        subtotal >= state.settings.freeDeliveryThreshold ? 0 : state.settings.deliveryFee;
      const total = Number((subtotal + deliveryFee).toFixed(2));
      const code = `TR-${state.orderCounter}`;

      const newOrder: Order = {
        id: `ord-${Date.now()}`,
        code,
        channel: 'delivery',
        items: cart.map((c) => ({
          menuItemId: c.menuItemId,
          name: c.name,
          price: c.price,
          quantity: c.quantity,
          spiciness: c.spiciness,
          notes: c.notes,
        })),
        subtotal,
        deliveryFee,
        total,
        status: 'pending',
        paymentMethod,
        paymentConfirmed: paymentMethod === 'yape',
        customer,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      const notif: AppNotification = {
        id: `notif-${Date.now()}`,
        title: `Pedido Delivery #${code} recibido`,
        message: `${customer.name} · S/ ${total.toFixed(2)} (${paymentMethod.toUpperCase()}). Enviado a cocina.`,
        audience: 'all',
        type: 'order',
        orderId: newOrder.id,
        createdAt: nowIso,
        read: false,
      };

      commitState(
        (prev) => {
          const lowStockNotifs: AppNotification[] = [];
          const nextMenu = prev.menu.map((m) => {
            const orderedQty = cart
              .filter((c) => c.menuItemId === m.id)
              .reduce((acc, c) => acc + c.quantity, 0);
            if (orderedQty === 0) return m;
            const nextStock = Math.max(0, m.stock - orderedQty);
            if (nextStock <= m.lowStockThreshold && m.stock > m.lowStockThreshold) {
              lowStockNotifs.push({
                id: `notif-stock-${m.id}-${Date.now()}`,
                title: nextStock === 0 ? `Agotado: ${m.name}` : `Stock bajo: ${m.name}`,
                message:
                  nextStock === 0
                    ? 'Se agotó en tiempo real y se ocultó para nuevos pedidos.'
                    : `Quedan solo ${nextStock} unidades disponibles.`,
                audience: 'admin',
                type: 'stock',
                createdAt: nowIso,
                read: false,
              });
            }
            return { ...m, stock: nextStock };
          });

          return {
            ...prev,
            menu: nextMenu,
            orders: [newOrder, ...prev.orders],
            notifications: [notif, ...lowStockNotifs, ...prev.notifications].slice(0, 40),
            orderCounter: prev.orderCounter + 1,
          };
        },
        notif,
        'new_order'
      );

      setSession((prev) => ({
        ...prev,
        activeOrderIds: [newOrder.id, ...prev.activeOrderIds],
      }));
      setCart([]);
      return newOrder;
    },
    [cart, commitState, state.orderCounter, state.settings.deliveryFee, state.settings.freeDeliveryThreshold]
  );

  const placeTableOrder = useCallback(
    (tableNumber: number, guestName?: string): Order | null => {
      if (cart.length === 0) return null;
      const nowIso = new Date().toISOString();
      const subtotal = Number(cart.reduce((sum, i) => sum + i.price * i.quantity, 0).toFixed(2));
      const existingOpenRounds = state.orders.filter(
        (o) =>
          o.channel === 'table' &&
          o.tableNumber === tableNumber &&
          o.status !== 'paid' &&
          o.status !== 'cancelled'
      ).length;
      const roundNumber = existingOpenRounds + 1;
      const code = `TR-${state.orderCounter}`;

      const newOrder: Order = {
        id: `ord-${Date.now()}`,
        code,
        channel: 'table',
        tableNumber,
        roundNumber,
        items: cart.map((c) => ({
          menuItemId: c.menuItemId,
          name: c.name,
          price: c.price,
          quantity: c.quantity,
          spiciness: c.spiciness,
          notes: c.notes,
        })),
        subtotal,
        deliveryFee: 0,
        total: subtotal,
        status: 'pending',
        paymentConfirmed: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      const notif: AppNotification = {
        id: `notif-${Date.now()}`,
        title: `Mesa ${tableNumber} · Ronda #${roundNumber} (#${code})`,
        message: `${cart.reduce((s, i) => s + i.quantity, 0)} platos enviados directo a cocina. Cuenta abierta.`,
        audience: 'all',
        type: 'order',
        orderId: newOrder.id,
        tableNumber,
        createdAt: nowIso,
        read: false,
      };

      commitState(
        (prev) => {
          const lowStockNotifs: AppNotification[] = [];
          const nextMenu = prev.menu.map((m) => {
            const orderedQty = cart
              .filter((c) => c.menuItemId === m.id)
              .reduce((acc, c) => acc + c.quantity, 0);
            if (orderedQty === 0) return m;
            const nextStock = Math.max(0, m.stock - orderedQty);
            if (nextStock <= m.lowStockThreshold && m.stock > m.lowStockThreshold) {
              lowStockNotifs.push({
                id: `notif-stock-${m.id}-${Date.now()}`,
                title: nextStock === 0 ? `Agotado: ${m.name}` : `Stock bajo: ${m.name}`,
                message:
                  nextStock === 0
                    ? 'Producto agotado en carta.'
                    : `Quedan ${nextStock} porciones en stock.`,
                audience: 'admin',
                type: 'stock',
                createdAt: nowIso,
                read: false,
              });
            }
            return { ...m, stock: nextStock };
          });

          const nextTables = prev.tables.map((t) =>
            t.tableNumber === tableNumber
              ? {
                  ...t,
                  billRequested: false,
                  guestName: guestName?.trim() || t.guestName || `Mesa ${tableNumber}`,
                }
              : t
          );

          return {
            ...prev,
            menu: nextMenu,
            tables: nextTables,
            orders: [newOrder, ...prev.orders],
            notifications: [notif, ...lowStockNotifs, ...prev.notifications].slice(0, 40),
            orderCounter: prev.orderCounter + 1,
          };
        },
        notif,
        'new_order'
      );

      setSession((prev) => ({
        ...prev,
        mode: 'table',
        tableNumber,
        activeOrderIds: [newOrder.id, ...prev.activeOrderIds],
      }));
      setCart([]);
      return newOrder;
    },
    [cart, commitState, state.orderCounter, state.orders]
  );

  const requestTableBill = useCallback(
    (tableNumber: number) => {
      const nowIso = new Date().toISOString();
      const openTotal = state.orders
        .filter(
          (o) =>
            o.channel === 'table' &&
            o.tableNumber === tableNumber &&
            o.status !== 'paid' &&
            o.status !== 'cancelled'
        )
        .reduce((acc, o) => acc + o.total, 0);

      const notif: AppNotification = {
        id: `notif-bill-${Date.now()}`,
        title: `Mesa ${tableNumber} solicitó la cuenta`,
        message: `Total acumulado S/ ${openTotal.toFixed(2)}. El mozo puede acercarse a cobrar.`,
        audience: 'admin',
        type: 'bill',
        tableNumber,
        createdAt: nowIso,
        read: false,
      };

      commitState(
        (prev) => ({
          ...prev,
          tables: prev.tables.map((t) =>
            t.tableNumber === tableNumber
              ? { ...t, billRequested: true, billRequestedAt: nowIso }
              : t
          ),
          notifications: [notif, ...prev.notifications].slice(0, 40),
        }),
        notif,
        'bill'
      );
    },
    [commitState, state.orders]
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus) => {
      const target = state.orders.find((o) => o.id === orderId);
      if (!target) return;
      const nowIso = new Date().toISOString();
      const channelLabel =
        target.channel === 'table' ? `Mesa ${target.tableNumber}` : `Delivery ${target.customer?.name || ''}`;
      const isReadyTable = status === 'ready' && target.channel === 'table';
      const notif: AppNotification = {
        id: `notif-status-${Date.now()}`,
        title: isReadyTable
          ? `¡Recoger en cocina! Mesa ${target.tableNumber} (#${target.code})`
          : `Pedido #${target.code}: ${STATUS_LABELS[status]}`,
        message: isReadyTable
          ? `${target.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')} listo para llevar.`
          : `${channelLabel} actualizado a "${STATUS_LABELS[status]}".`,
        audience: isReadyTable ? 'waiter' : 'all',
        type: 'status',
        orderId,
        tableNumber: target.tableNumber,
        createdAt: nowIso,
        read: false,
      };

      commitState(
        (prev) => ({
          ...prev,
          orders: prev.orders.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  status,
                  updatedAt: nowIso,
                  paidAt: status === 'paid' ? nowIso : o.paidAt,
                  paymentConfirmed: status === 'paid' ? true : o.paymentConfirmed,
                }
              : o
          ),
          notifications: [notif, ...prev.notifications].slice(0, 40),
        }),
        notif,
        isReadyTable ? 'bill' : 'status'
      );
    },
    [commitState, state.orders]
  );

  const closeTableAccount = useCallback(
    (tableNumber: number, paymentMethod: PaymentMethod) => {
      const nowIso = new Date().toISOString();
      const openOrders = state.orders.filter(
        (o) =>
          o.channel === 'table' &&
          o.tableNumber === tableNumber &&
          o.status !== 'paid' &&
          o.status !== 'cancelled'
      );
      if (openOrders.length === 0) return;
      const totalAmount = openOrders.reduce((acc, o) => acc + o.total, 0);

      const notif: AppNotification = {
        id: `notif-paid-${Date.now()}`,
        title: `Mesa ${tableNumber} cobrada y liberada`,
        message: `Venta cerrada por S/ ${totalAmount.toFixed(2)} vía ${paymentMethod.toUpperCase()}.`,
        audience: 'admin',
        type: 'status',
        tableNumber,
        createdAt: nowIso,
        read: false,
      };

      commitState(
        (prev) => ({
          ...prev,
          orders: prev.orders.map((o) =>
            o.channel === 'table' &&
            o.tableNumber === tableNumber &&
            o.status !== 'paid' &&
            o.status !== 'cancelled'
              ? {
                  ...o,
                  status: 'paid',
                  paymentMethod,
                  paymentConfirmed: true,
                  updatedAt: nowIso,
                  paidAt: nowIso,
                }
              : o
          ),
          tables: prev.tables.map((t) =>
            t.tableNumber === tableNumber
              ? { ...t, billRequested: false, billRequestedAt: undefined, guestName: undefined }
              : t
          ),
          notifications: [notif, ...prev.notifications].slice(0, 40),
        }),
        notif,
        'status'
      );
    },
    [commitState, state.orders]
  );

  const markDeliveryPaid = useCallback(
    (orderId: string, paymentMethod: PaymentMethod) => {
      const target = state.orders.find((o) => o.id === orderId);
      if (!target) return;
      const nowIso = new Date().toISOString();
      const notif: AppNotification = {
        id: `notif-delpaid-${Date.now()}`,
        title: `Delivery #${target.code} completado`,
        message: `Entregado y cobrado S/ ${target.total.toFixed(2)} (${paymentMethod.toUpperCase()}).`,
        audience: 'all',
        type: 'status',
        orderId,
        createdAt: nowIso,
        read: false,
      };
      commitState(
        (prev) => ({
          ...prev,
          orders: prev.orders.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  status: 'paid',
                  paymentMethod,
                  paymentConfirmed: true,
                  updatedAt: nowIso,
                  paidAt: nowIso,
                }
              : o
          ),
          notifications: [notif, ...prev.notifications].slice(0, 40),
        }),
        notif,
        'status'
      );
    },
    [commitState, state.orders]
  );

  const updateItemStock = useCallback(
    (itemId: string, stock: number) => {
      const clamped = Math.max(0, Math.min(999, Math.floor(stock)));
      commitState((prev) => ({
        ...prev,
        menu: prev.menu.map((m) => (m.id === itemId ? { ...m, stock: clamped } : m)),
      }));
    },
    [commitState]
  );

  const adjustItemStock = useCallback(
    (itemId: string, delta: number) => {
      commitState((prev) => ({
        ...prev,
        menu: prev.menu.map((m) =>
          m.id === itemId ? { ...m, stock: Math.max(0, Math.min(999, m.stock + delta)) } : m
        ),
      }));
    },
    [commitState]
  );

  const updateMenuItem = useCallback(
    (itemId: string, patch: Partial<MenuItem>) => {
      commitState((prev) => ({
        ...prev,
        menu: prev.menu.map((m) => (m.id === itemId ? { ...m, ...patch } : m)),
      }));
    },
    [commitState]
  );

  const updateSettings = useCallback(
    (patch: Partial<RestaurantSettings>) => {
      commitState((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...patch },
      }));
    },
    [commitState]
  );

  const markAllNotificationsRead = useCallback(() => {
    commitState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, [commitState]);

  const markNotificationRead = useCallback(
    (id: string) => {
      commitState((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
      }));
    },
    [commitState]
  );

  const simulateIncomingOrder = useCallback(() => {
    const nowIso = new Date().toISOString();
    const isTable = Math.random() > 0.45;
    const tableNum = Math.floor(Math.random() * 8) + 1;
    const sampleDishes = [
      { menuItemId: 'cev-trucha', name: 'Ceviche de Trucha', price: 23, quantity: 1, spiciness: 'Ají medio' as SpicinessLevel },
      { menuItemId: 'trio-mar-rio', name: 'Trío Mar y Río', price: 35, quantity: 1, spiciness: 'Ají suave' as SpicinessLevel },
      { menuItemId: 'beb-chicha-1l', name: 'Chicha Morada 1 LT', price: 15, quantity: 1 },
    ];
    const picked = sampleDishes.slice(0, 2);
    const subtotal = picked.reduce((acc, i) => acc + i.price * i.quantity, 0);
    const deliveryFee = !isTable && subtotal < state.settings.freeDeliveryThreshold ? state.settings.deliveryFee : 0;
    const total = subtotal + deliveryFee;
    const code = `TR-${state.orderCounter}`;

    const newOrder: Order = {
      id: `ord-sim-${Date.now()}`,
      code,
      channel: isTable ? 'table' : 'delivery',
      tableNumber: isTable ? tableNum : undefined,
      roundNumber: isTable ? 1 : undefined,
      items: picked,
      subtotal,
      deliveryFee,
      total,
      status: 'pending',
      paymentMethod: isTable ? undefined : 'yape',
      paymentConfirmed: !isTable,
      customer: isTable
        ? undefined
        : {
            name: 'Cliente Demo Huancayo',
            phone: '964552019',
            address: 'Calle Real 845, Huancayo',
            reference: 'Cerca a Plaza Huamanmarca',
            yapeOperationCode: `YP-${Math.floor(10000 + Math.random() * 89999)}`,
          },
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const notif: AppNotification = {
      id: `notif-sim-${Date.now()}`,
      title: isTable ? `Nuevo pedido Mesa ${tableNum} (#${code})` : `Nuevo Delivery #${code}`,
      message: `Pedido simulado por S/ ${total.toFixed(2)} ingresado a cocina.`,
      audience: 'all',
      type: 'order',
      orderId: newOrder.id,
      tableNumber: isTable ? tableNum : undefined,
      createdAt: nowIso,
      read: false,
    };

    commitState(
      (prev) => ({
        ...prev,
        orders: [newOrder, ...prev.orders],
        notifications: [notif, ...prev.notifications].slice(0, 40),
        orderCounter: prev.orderCounter + 1,
      }),
      notif,
      'new_order'
    );
  }, [commitState, state.orderCounter, state.settings.deliveryFee, state.settings.freeDeliveryThreshold]);

  const resetDemoData = useCallback(() => {
    const fresh = createSeedState();
    setCart([]);
    setState(fresh);
    persistAndBroadcast(fresh);
    showToast({
      id: `notif-reset-${Date.now()}`,
      title: 'Datos demo restaurados',
      message: 'Carta, stock, mesas y pedidos iniciales restablecidos.',
      audience: 'all',
      type: 'info',
      createdAt: new Date().toISOString(),
      read: true,
    });
  }, [persistAndBroadcast, showToast]);

  const getTableOpenOrders = useCallback(
    (tableNumber: number) =>
      state.orders.filter(
        (o) =>
          o.channel === 'table' &&
          o.tableNumber === tableNumber &&
          o.status !== 'paid' &&
          o.status !== 'cancelled'
      ),
    [state.orders]
  );

  const getTableOpenTotal = useCallback(
    (tableNumber: number) =>
      getTableOpenOrders(tableNumber).reduce((sum, o) => sum + o.total, 0),
    [getTableOpenOrders]
  );

  const unreadCount = useMemo(
    () => state.notifications.filter((n) => !n.read).length,
    [state.notifications]
  );

  const value: RestaurantContextValue = {
    profile,
    loginWithPin,
    logoutStaff,
    view,
    setView,
    session,
    enterDeliveryMode,
    enterTableMode,
    menu: state.menu,
    orders: state.orders,
    tables: state.tables,
    notifications: state.notifications,
    unreadCount,
    activeToast,
    dismissToast,
    settings: state.settings,
    cart,
    cartCount,
    cartSubtotal,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    placeDeliveryOrder,
    placeTableOrder,
    requestTableBill,
    updateOrderStatus,
    closeTableAccount,
    markDeliveryPaid,
    updateItemStock,
    adjustItemStock,
    updateMenuItem,
    updateSettings,
    markAllNotificationsRead,
    markNotificationRead,
    simulateIncomingOrder,
    resetDemoData,
    getTableOpenOrders,
    getTableOpenTotal,
  };

  return <RestaurantContext.Provider value={value}>{children}</RestaurantContext.Provider>;
};

export function useRestaurant() {
  const ctx = useContext(RestaurantContext);
  if (!ctx) throw new Error('useRestaurant must be used inside RestaurantProvider');
  return ctx;
}
