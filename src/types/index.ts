export type MenuCategoryId =
  | 'ceviches'
  | 'leches'
  | 'frituras'
  | 'arroces'
  | 'duos'
  | 'trios'
  | 'sopas'
  | 'entradas'
  | 'bebidas';

export interface MenuCategory {
  id: MenuCategoryId;
  name: string;
  shortName: string;
  tagline: string;
  image: string;
}

export type SpicinessLevel = 'Sin ají' | 'Ají suave' | 'Ají medio' | 'Picante huancaíno';

export interface MenuItem {
  id: string;
  categoryId: MenuCategoryId;
  name: string;
  description: string;
  price: number;
  image: string;
  stock: number;
  lowStockThreshold: number;
  prepMinutes: number;
  featured?: boolean;
  supportsSpiciness?: boolean;
  isDrink?: boolean;
  active: boolean;
}

export interface CartItem {
  cartKey: string;
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  spiciness?: SpicinessLevel;
  notes?: string;
  image: string;
}

export type OrderChannel = 'delivery' | 'table';

export type TableOrderingMode = 'direct_kitchen' | 'view_only';

export type OrderStatus =
  | 'pending'
  | 'preparing'
  | 'ready'
  | 'on_the_way'
  | 'delivered'
  | 'paid'
  | 'cancelled';

export type PaymentMethod = 'yape' | 'efectivo' | 'tarjeta' | 'plin';

export interface OrderItem {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  spiciness?: SpicinessLevel;
  notes?: string;
}

export interface DeliveryCustomerInfo {
  name: string;
  phone: string;
  address: string;
  reference?: string;
  yapeOperationCode?: string;
}

export interface Order {
  id: string;
  code: string;
  channel: OrderChannel;
  tableNumber?: number;
  roundNumber?: number;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  status: OrderStatus;
  paymentMethod?: PaymentMethod;
  paymentConfirmed: boolean;
  customer?: DeliveryCustomerInfo;
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
  paidAt?: string;
}

export interface TableState {
  tableNumber: number;
  label: string;
  seats: number;
  billRequested: boolean;
  billRequestedAt?: string;
  guestName?: string;
}

export type NotificationAudience = 'all' | 'customer' | 'kitchen' | 'waiter' | 'admin';

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  audience: NotificationAudience;
  type: 'order' | 'status' | 'bill' | 'stock' | 'info';
  orderId?: string;
  tableNumber?: number;
  createdAt: string;
  read: boolean;
}

export interface RestaurantSettings {
  businessName: string;
  slogan: string;
  city: string;
  address: string;
  whatsappPhone: string; // e.g. 51964812345
  yapeNumber: string; // e.g. 964 812 345
  yapeHolder: string;
  tableOrderingMode: TableOrderingMode;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  soundEnabled: boolean;
  adminPin: string;
  kitchenPin: string;
  waiterPin: string;
}

export type UserProfile = 'customer' | 'kitchen' | 'waiter' | 'admin';

export type AppView = 'portal' | 'catalog' | 'kitchen' | 'waiter' | 'tables' | 'admin' | 'reports';

export interface ActiveCustomerSession {
  mode: 'delivery' | 'table';
  tableNumber: number;
  activeOrderIds: string[];
}
