import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChefHat, Delete, Lock, ShieldCheck, UtensilsCrossed, X } from 'lucide-react';
import { useRestaurant } from '../store/RestaurantContext';

interface StaffPinModalProps {
  open: boolean;
  onClose: () => void;
}

export const StaffPinModal: React.FC<StaffPinModalProps> = ({ open, onClose }) => {
  const { loginWithPin, settings } = useRestaurant();
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  useEffect(() => {
    if (open) {
      setPin('');
      setError(false);
    }
  }, [open]);

  const submitPin = (candidate: string) => {
    const matched = loginWithPin(candidate);
    if (matched) {
      setPin('');
      setError(false);
      onClose();
    } else {
      setError(true);
      window.setTimeout(() => {
        setPin('');
        setError(false);
      }, 650);
    }
  };

  const handleDigit = (digit: string) => {
    if (pin.length >= 4) return;
    const next = pin + digit;
    setPin(next);
    setError(false);
    if (next.length === 4) {
      window.setTimeout(() => submitPin(next), 120);
    }
  };

  const handleBackspace = () => {
    setPin((prev) => prev.slice(0, -1));
    setError(false);
  };

  const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#062129]/65 backdrop-blur-sm p-0 sm:p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl bg-white p-6 shadow-2xl border border-[#0B252E]/10"
          >
            <div className="w-10 h-1.5 bg-[#0B252E]/15 rounded-full mx-auto mb-4 sm:hidden" />

            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#0B252E] text-[#FDE047] flex items-center justify-center shrink-0">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-xl font-bold text-[#0B252E]">
                    Acceso Staff
                  </h2>
                  <p className="text-xs text-[#0B252E]/60">Clave de 4 dígitos</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar"
                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#0B252E]/55 hover:bg-[#0B252E]/5 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 4-Digit Visual Dots */}
            <motion.div
              animate={error ? { x: [-8, 8, -6, 6, 0] } : { x: 0 }}
              transition={{ duration: 0.3 }}
              className="mt-6 flex items-center justify-center gap-4"
            >
              {[0, 1, 2, 3].map((idx) => {
                const filled = idx < pin.length;
                return (
                  <div
                    key={idx}
                    className={`w-12 h-14 rounded-2xl border-2 flex items-center justify-center transition-colors ${
                      error
                        ? 'border-[#D93E1E] bg-[#FFF0EC]'
                        : filled
                        ? 'border-[#0B8E9A] bg-[#E3F6F8]'
                        : 'border-[#0B252E]/12 bg-[#F6FAFB]'
                    }`}
                  >
                    <div
                      className={`w-3.5 h-3.5 rounded-full transition-transform ${
                        filled
                          ? error
                            ? 'bg-[#D93E1E] scale-100'
                            : 'bg-[#0B252E] scale-100'
                          : 'bg-transparent scale-0'
                      }`}
                    />
                  </div>
                );
              })}
            </motion.div>

            <p
              className={`mt-3 text-center text-xs font-semibold min-h-[18px] ${
                error ? 'text-[#D93E1E]' : 'text-[#0B252E]/55'
              }`}
            >
              {error ? 'Clave incorrecta · Intenta nuevamente' : 'Ingresa clave de Admin, Cocina o Mozo'}
            </p>

            {/* Touch-friendly Numeric Keypad */}
            <div className="mt-4 grid grid-cols-3 gap-2.5">
              {digits.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => handleDigit(d)}
                  className="min-h-[54px] rounded-2xl bg-[#F6FAFB] hover:bg-[#E3F6F8] active:scale-95 font-mono text-xl font-bold text-[#0B252E] transition-all cursor-pointer"
                >
                  {d}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setPin('')}
                className="min-h-[54px] rounded-2xl text-xs font-bold text-[#0B252E]/55 hover:bg-[#F6FAFB] transition-colors cursor-pointer"
              >
                Limpiar
              </button>

              <button
                type="button"
                onClick={() => handleDigit('0')}
                className="min-h-[54px] rounded-2xl bg-[#F6FAFB] hover:bg-[#E3F6F8] active:scale-95 font-mono text-xl font-bold text-[#0B252E] transition-all cursor-pointer"
              >
                0
              </button>

              <button
                type="button"
                onClick={handleBackspace}
                aria-label="Borrar dígito"
                className="min-h-[54px] rounded-2xl flex items-center justify-center text-[#0B252E]/70 hover:bg-[#F6FAFB] active:scale-95 transition-all cursor-pointer"
              >
                <Delete className="w-5 h-5" />
              </button>
            </div>

            {/* Quick demo access helper */}
            <div className="mt-5 pt-4 border-t border-[#0B252E]/8 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => submitPin(settings.adminPin)}
                className="min-h-[44px] px-2 rounded-xl bg-[#F6FAFB] hover:bg-[#E3F6F8] text-[#0B252E] text-[11px] font-bold flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#0B8E9A]" />
                <span>Admin {settings.adminPin}</span>
              </button>
              <button
                type="button"
                onClick={() => submitPin(settings.kitchenPin)}
                className="min-h-[44px] px-2 rounded-xl bg-[#F6FAFB] hover:bg-[#FFF0EC] text-[#0B252E] text-[11px] font-bold flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer"
              >
                <ChefHat className="w-3.5 h-3.5 text-[#E85231]" />
                <span>Cocina {settings.kitchenPin}</span>
              </button>
              <button
                type="button"
                onClick={() => submitPin(settings.waiterPin)}
                className="min-h-[44px] px-2 rounded-xl bg-[#F6FAFB] hover:bg-[#FFF8EB] text-[#0B252E] text-[11px] font-bold flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer"
              >
                <UtensilsCrossed className="w-3.5 h-3.5 text-[#D97706]" />
                <span>Mozo {settings.waiterPin}</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
