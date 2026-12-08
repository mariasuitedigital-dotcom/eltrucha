import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Bell, CheckCheck, ChefHat, Package, Receipt, Utensils, X } from 'lucide-react';
import { useRestaurant } from '../store/RestaurantContext';
import { AppNotification } from '../types';

function formatRelativeTime(iso: string) {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return 'Ahora mismo';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `Hace ${mins} min`;
  const hrs = Math.floor(mins / 60);
  return `Hace ${hrs} h`;
}

function getNotifIcon(type: AppNotification['type']) {
  switch (type) {
    case 'order':
      return <ChefHat className="w-4 h-4 text-[#0B8E9A]" />;
    case 'bill':
      return <Receipt className="w-4 h-4 text-[#D93E1E]" />;
    case 'stock':
      return <Package className="w-4 h-4 text-[#F59E0B]" />;
    case 'status':
      return <Utensils className="w-4 h-4 text-[#5C9E00]" />;
    default:
      return <Bell className="w-4 h-4 text-[#0B8E9A]" />;
  }
}

export const LiveToastBanner: React.FC = () => {
  const { profile, activeToast, dismissToast } = useRestaurant();

  if (profile === 'customer') return null;

  return (
    <div className="fixed top-16 md:top-20 right-4 left-4 md:left-auto md:w-[380px] z-50 pointer-events-none">
      <AnimatePresence>
        {activeToast && (
          <motion.div
            key={activeToast.id}
            initial={{ opacity: 0, y: -16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto rounded-2xl bg-[#0B252E] text-white p-4 shadow-2xl border border-white/10 flex items-start gap-3"
          >
            <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0 mt-0.5">
              {getNotifIcon(activeToast.type)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold leading-snug">{activeToast.title}</p>
              <p className="text-xs text-white/75 mt-0.5 leading-relaxed">{activeToast.message}</p>
            </div>
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Cerrar notificación"
              className="min-h-[36px] min-w-[36px] -mr-1 -mt-1 rounded-lg flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

interface NotificationDrawerProps {
  open: boolean;
  onClose: () => void;
}

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({ open, onClose }) => {
  const { profile, notifications, unreadCount, markAllNotificationsRead, markNotificationRead, setView } =
    useRestaurant();

  if (profile === 'customer') return null;

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#062129]/45 backdrop-blur-xs"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl flex flex-col border-l border-[#0B252E]/10"
          >
            <div className="p-5 border-b border-[#0B252E]/10 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#0B252E]">Notificaciones en tiempo real</h2>
                <p className="text-xs text-[#0B252E]/60 mt-0.5">
                  {unreadCount > 0 ? `${unreadCount} sin leer` : 'Todo al día'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-xl text-xs font-semibold text-[#0B8E9A] hover:bg-[#E3F6F8] transition-colors cursor-pointer"
                  >
                    <CheckCheck className="w-4 h-4" />
                    Leer todo
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Cerrar panel"
                  className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#0B252E]/60 hover:bg-[#0B252E]/5 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-[#0B252E]/8">
              {notifications.length === 0 ? (
                <div className="p-10 text-center text-sm text-[#0B252E]/55">
                  Aún no hay alertas registradas.
                </div>
              ) : (
                notifications.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      markNotificationRead(n.id);
                      if (profile === 'admin') {
                        if (n.type === 'bill') setView('tables');
                        else if (n.type === 'stock') setView('admin');
                        else if (n.type === 'order') setView('kitchen');
                      } else if (profile === 'kitchen') {
                        setView('kitchen');
                      } else if (profile === 'waiter') {
                        setView('waiter');
                      }
                      onClose();
                    }}
                    className={`w-full text-left p-4 flex items-start gap-3 hover:bg-[#F6FAFB] transition-colors cursor-pointer ${
                      !n.read ? 'bg-[#E3F6F8]/40' : ''
                    }`}
                  >
                    <div className="w-9 h-9 rounded-xl bg-[#F6FAFB] border border-[#0B252E]/8 flex items-center justify-center shrink-0 mt-0.5">
                      {getNotifIcon(n.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-[#0B252E] truncate">{n.title}</p>
                        <span className="text-[11px] text-[#0B252E]/50 whitespace-nowrap shrink-0">
                          {formatRelativeTime(n.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs text-[#0B252E]/70 mt-1 leading-relaxed">{n.message}</p>
                    </div>
                  </button>
                ))
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
