import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Flame, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { MenuItem, SpicinessLevel } from '../types';
import { DishImage } from './DishImage';

const SPICINESS_OPTIONS: SpicinessLevel[] = [
  'Sin ají',
  'Ají suave',
  'Ají medio',
  'Picante huancaíno',
];

interface DishDetailModalProps {
  item: MenuItem | null;
  onClose: () => void;
  onAdd: (item: MenuItem, qty: number, spiciness?: SpicinessLevel, notes?: string) => void;
  isViewOnly: boolean;
}

export const DishDetailModal: React.FC<DishDetailModalProps> = ({
  item,
  onClose,
  onAdd,
  isViewOnly,
}) => {
  const [qty, setQty] = useState(1);
  const [spiciness, setSpiciness] = useState<SpicinessLevel>('Ají suave');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (item) {
      setQty(1);
      setSpiciness('Ají suave');
      setNotes('');
    }
  }, [item]);

  return (
    <AnimatePresence>
      {item && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#062129]/60 backdrop-blur-sm p-0 sm:p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 32 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-white overflow-hidden shadow-2xl max-h-[92vh] flex flex-col"
          >
            <div className="relative aspect-[16/10] w-full bg-[#E3F6F8] shrink-0">
              <DishImage src={item.image} alt={item.name} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#062129]/75 via-transparent to-transparent" />
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar"
                className="absolute top-4 right-4 min-h-[42px] min-w-[42px] rounded-full bg-[#062129]/65 text-white flex items-center justify-center hover:bg-[#062129] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-4 text-white">
                <h3 className="font-display text-2xl font-bold leading-tight">{item.name}</h3>
                <span className="font-mono text-2xl font-bold text-[#FDE047] tabular-nums whitespace-nowrap">
                  S/ {item.price.toFixed(2)}
                </span>
              </div>
            </div>

            <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
              <div className="text-xs text-[#0B252E]/60 flex items-center gap-2">
                <span>Preparación aprox. {item.prepMinutes} min</span>
                <span aria-hidden="true">·</span>
                <span className={item.stock === 0 ? 'text-[#D93E1E] font-semibold' : ''}>
                  {item.stock === 0 ? 'Agotado hoy' : `${item.stock} disponibles`}
                </span>
              </div>

              <p className="text-sm text-[#0B252E]/80 leading-relaxed">{item.description}</p>

              {!isViewOnly && item.supportsSpiciness && (
                <div>
                  <label className="text-xs font-semibold text-[#0B252E] flex items-center gap-1.5 mb-2.5">
                    <Flame className="w-4 h-4 text-[#E85231]" />
                    Nivel de ají
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {SPICINESS_OPTIONS.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setSpiciness(opt)}
                        className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                          spiciness === opt
                            ? 'bg-[#0B8E9A] text-white border-[#0B8E9A]'
                            : 'bg-white text-[#0B252E] border-[#0B252E]/12 hover:border-[#0B8E9A]'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {!isViewOnly && (
                <div>
                  <label
                    htmlFor="dish-notes"
                    className="block text-xs font-semibold text-[#0B252E] mb-2"
                  >
                    Indicaciones para cocina (opcional)
                  </label>
                  <input
                    id="dish-notes"
                    type="text"
                    maxLength={120}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Ej. Sin cebolla, yuca bien dorada, limón aparte..."
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#0B252E]/15 text-sm text-[#0B252E] placeholder:text-[#0B252E]/40 focus:outline-none focus:border-[#0B8E9A]"
                  />
                </div>
              )}
            </div>

            <div className="p-4 sm:p-5 border-t border-[#0B252E]/10 bg-[#F6FAFB] pb-safe">
              {isViewOnly ? (
                <div className="text-center space-y-3">
                  <p className="text-xs text-[#0B252E]/70">
                    Carta digital en mesa · Pide este plato directamente a tu mozo.
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full min-h-[48px] rounded-xl bg-[#0B252E] text-white font-semibold text-sm hover:bg-[#0D3D4A] transition-colors cursor-pointer"
                  >
                    Volver a la carta
                  </button>
                </div>
              ) : item.stock <= 0 ? (
                <button
                  type="button"
                  disabled
                  className="w-full min-h-[48px] rounded-xl bg-[#0B252E]/15 text-[#0B252E]/50 font-semibold text-sm cursor-not-allowed"
                >
                  Agotado temporalmente
                </button>
              ) : (
                <div className="flex items-center gap-3">
                  <div className="flex items-center rounded-xl border border-[#0B252E]/15 bg-white">
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      aria-label="Disminuir cantidad"
                      className="min-h-[48px] min-w-[44px] flex items-center justify-center text-[#0B252E] hover:bg-[#F6FAFB] rounded-l-xl cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-9 text-center font-mono font-bold text-sm tabular-nums">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.min(item.stock, q + 1))}
                      aria-label="Aumentar cantidad"
                      className="min-h-[48px] min-w-[44px] flex items-center justify-center text-[#0B252E] hover:bg-[#F6FAFB] rounded-r-xl cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onAdd(
                        item,
                        qty,
                        item.supportsSpiciness ? spiciness : undefined,
                        notes
                      );
                      onClose();
                    }}
                    className="flex-1 min-h-[48px] px-4 rounded-xl bg-[#E85231] hover:bg-[#D93E1E] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#E85231]/20 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>Agregar · S/ {(item.price * qty).toFixed(2)}</span>
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
