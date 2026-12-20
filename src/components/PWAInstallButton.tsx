import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  MoreVertical,
  PlusSquare,
  Share,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import { IMAGES } from '../data/menuData';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'hero' | 'compact';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'compact' }) => {
  const { isInstallable, isInstalled, isInstalling, isIOS, isInIframe, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  if (isInstalled) {
    return null;
  }

  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';

  const handleClick = async () => {
    if (isInstallable) {
      const result = await install();
      if (result === 'unavailable') {
        setShowGuide(true);
      }
      return;
    }
    setShowGuide(true);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(currentUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      // Clipboard fallback ignored silently
    }
  };

  const subLabel = isInstalling
    ? 'Instalando...'
    : isInstallable
    ? '1 toque · App nativa'
    : isIOS
    ? 'Agregar a inicio'
    : 'App en tu celular';

  return (
    <>
      {variant === 'hero' ? (
        <motion.button
          type="button"
          disabled={isInstalling}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={handleClick}
          className="group inline-flex items-center gap-2.5 min-h-[46px] pl-2 pr-4 py-1.5 rounded-2xl bg-gradient-to-r from-[#0B8E9A] via-[#11A3B0] to-[#0B8E9A] text-white border border-white/25 shadow-[0_8px_28px_rgba(11,142,154,0.45)] hover:shadow-[0_10px_34px_rgba(11,142,154,0.65)] transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-70"
        >
          <span className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
            <Download className="w-4 h-4 text-[#FDE047] group-hover:translate-y-0.5 transition-transform" />
          </span>
          <span className="text-left leading-tight">
            <span className="block text-xs font-extrabold tracking-tight">Instalar App</span>
            <span className="block text-[10px] text-white/85 font-medium">{subLabel}</span>
          </span>
        </motion.button>
      ) : (
        <button
          type="button"
          disabled={isInstalling}
          onClick={handleClick}
          className="inline-flex items-center justify-center gap-2 min-h-[40px] px-3.5 py-2 rounded-xl bg-[#0B252E] hover:bg-[#0B8E9A] text-white text-xs font-bold shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-70"
        >
          {isInstallable ? (
            <Download className="w-3.5 h-3.5 text-[#FDE047]" />
          ) : (
            <Smartphone className="w-3.5 h-3.5 text-[#FDE047]" />
          )}
          <span>{isInstalling ? 'Instalando...' : 'Instalar App'}</span>
        </button>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#062129]/75 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setShowGuide(false)}
        >
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="app-modal w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl bg-white p-6 shadow-2xl border border-[#0B252E]/10 text-[#0B252E]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 bg-[#0B252E]/15 rounded-full mx-auto mb-4 sm:hidden" />

            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src={IMAGES.businessLogo}
                  alt="El Trucha"
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-full object-cover border-2 border-[#0B8E9A]/40 bg-[#05222B] shadow-sm shrink-0"
                />
                <div>
                  <h3 className="font-display text-lg font-bold text-[#0B252E]">
                    Instalar El Trucha
                  </h3>
                  <p className="text-xs text-[#0B8E9A] font-semibold">App Nativa en tu Celular</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Cerrar"
                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#0B252E]/60 hover:bg-[#0B252E]/5 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-5 space-y-3 text-sm text-[#0B252E]/85">
              {isInIframe ? (
                <>
                  <p className="text-xs leading-relaxed text-[#0B252E]/75">
                    Para que tu celular muestre el botón directo de instalación nativa, abre la app fuera de esta vista previa:
                  </p>
                  <a
                    href={currentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full min-h-[46px] px-4 rounded-xl bg-[#0B8E9A] hover:bg-[#087680] text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors"
                  >
                    <ExternalLink className="w-4 h-4 text-[#FDE047]" />
                    Abrir App en pestaña directa
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="w-full min-h-[42px] px-4 rounded-xl bg-[#F6FAFB] hover:bg-[#E3F6F8] border border-[#0B252E]/10 text-[#0B252E] font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="w-4 h-4 text-[#16A34A]" />
                        Enlace copiado para abrir en el celular
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 text-[#0B8E9A]" />
                        Copiar enlace de la App
                      </>
                    )}
                  </button>
                </>
              ) : isIOS ? (
                <>
                  <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#F6FAFB]">
                    <span className="w-8 h-8 rounded-xl bg-[#0B8E9A]/15 text-[#0B8E9A] flex items-center justify-center shrink-0">
                      <Share className="w-4 h-4" />
                    </span>
                    <p className="text-xs font-medium leading-snug">
                      1. Toca <strong className="text-[#0B252E]">Compartir</strong> en la barra inferior de Safari.
                    </p>
                  </div>
                  <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#F6FAFB]">
                    <span className="w-8 h-8 rounded-xl bg-[#E85231]/15 text-[#E85231] flex items-center justify-center shrink-0">
                      <PlusSquare className="w-4 h-4" />
                    </span>
                    <p className="text-xs font-medium leading-snug">
                      2. Elige <strong className="text-[#0B252E]">Agregar a inicio</strong> y se instalará con el ícono de El Trucha.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#F6FAFB]">
                    <span className="w-8 h-8 rounded-xl bg-[#0B8E9A]/15 text-[#0B8E9A] flex items-center justify-center shrink-0">
                      <MoreVertical className="w-4 h-4" />
                    </span>
                    <p className="text-xs font-medium leading-snug">
                      1. Toca el menú <strong className="text-[#0B252E]">⋮</strong> arriba a la derecha en Chrome.
                    </p>
                  </div>
                  <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#F6FAFB]">
                    <span className="w-8 h-8 rounded-xl bg-[#E85231]/15 text-[#E85231] flex items-center justify-center shrink-0">
                      <Download className="w-4 h-4" />
                    </span>
                    <p className="text-xs font-medium leading-snug">
                      2. Toca <strong className="text-[#0B252E]">Instalar aplicación</strong> para tenerla como app real en tu celular.
                    </p>
                  </div>
                </>
              )}
            </div>

            {!isInIframe && (
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="mt-5 w-full min-h-[46px] rounded-xl bg-[#0B8E9A] hover:bg-[#087680] text-white font-bold text-sm transition-colors cursor-pointer"
              >
                Entendido
              </button>
            )}
          </motion.div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 md:bottom-5 left-4 z-50 flex items-center gap-2 rounded-xl bg-[#0B252E] text-white px-4 py-2.5 text-xs font-medium shadow-xl border border-white/10">
      <WifiOff className="w-4 h-4 text-[#F59E0B]" />
      <span>Modo sin conexión · Carta disponible</span>
    </div>
  );
};
