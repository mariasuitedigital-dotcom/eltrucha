import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Bike,
  MapPin,
  QrCode,
} from 'lucide-react';
import { IMAGES } from '../data/menuData';
import { useRestaurant } from '../store/RestaurantContext';
import { DishImage } from './DishImage';
import { PWAInstallButton } from './PWAInstallButton';
import { ThemeToggleButton } from './ThemeToggleButton';

interface EntryPortalScreenProps {
  skipSplash?: boolean;
  onSplashComplete: () => void;
  onLogoTap: () => void;
}

const BACKDROP_SLIDES = [
  IMAGES.heroCeviche,
  IMAGES.trioMarino,
  IMAGES.chicharron,
  IMAGES.arrozMariscos,
];

export const EntryPortalScreen: React.FC<EntryPortalScreenProps> = ({
  skipSplash = false,
  onSplashComplete,
  onLogoTap,
}) => {
  const {
    branches,
    activeBranch,
    selectBranch,
    tables,
    enterDeliveryMode,
    enterTableMode,
  } = useRestaurant();

  const [phase, setPhase] = useState<'splash' | 'select' | 'tables'>(
    skipSplash ? 'select' : 'splash'
  );
  const [slideIdx, setSlideIdx] = useState(0);

  // Cinematic 3.6s Netflix/Disney+-style intro splash -> smooth auto-transition into selection gate
  useEffect(() => {
    if (phase !== 'splash') return;
    const timer = window.setTimeout(() => {
      setPhase('select');
      onSplashComplete();
    }, 3600);
    return () => window.clearTimeout(timer);
  }, [phase, onSplashComplete]);

  // Slow, calm Ken Burns photo crossfade behind selection gate
  useEffect(() => {
    if (phase === 'splash') return;
    const id = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % BACKDROP_SLIDES.length);
    }, 7600);
    return () => window.clearInterval(id);
  }, [phase]);

  return (
    <div
      data-portal-surface
      className="relative h-[100dvh] w-full overflow-hidden bg-[#EEF7F9] dark:bg-[#04141A] text-[#0B252E] dark:text-white flex flex-col transition-colors duration-300"
    >
      {/* Ambient Animated Photography Backdrop */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={slideIdx}
            initial={{ opacity: 0, scale: 1.12 }}
            animate={{ opacity: phase === 'splash' ? 0.22 : 0.34, scale: 1.02 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 2.4, ease: 'easeOut' }}
            className="absolute inset-0"
          >
            <DishImage
              src={BACKDROP_SLIDES[slideIdx]}
              alt="Cevichería El Trucha Huancayo"
              className="w-full h-full object-cover"
            />
          </motion.div>
        </AnimatePresence>

        {/* Adaptive coastal light / deep ocean dark atmospheric vignette */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#F4FAFB]/92 via-[#EEF7F9]/84 to-[#E6F4F7]/94 dark:from-[#04141A]/90 dark:via-[#062129]/75 dark:to-[#04141A]/95 transition-colors duration-300" />
        <motion.div
          animate={{
            opacity: [0.32, 0.56, 0.32],
            scale: [1, 1.09, 1],
          }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-32 left-1/2 -translate-x-1/2 w-[680px] h-[420px] rounded-full bg-[#0B8E9A]/25 blur-[110px]"
        />
        <motion.div
          animate={{
            opacity: [0.2, 0.38, 0.2],
            scale: [1.05, 0.96, 1.05],
          }}
          transition={{ duration: 10.5, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -bottom-32 right-0 w-[520px] h-[380px] rounded-full bg-[#E85231]/20 blur-[120px]"
        />
      </div>

      {/* Top Andean-Coastal Luminous Accent Line */}
      <div className="relative z-20 h-1 w-full andean-stripe shrink-0" />

      <AnimatePresence mode="wait">
        {/* STAGE 1: SLOW CINEMATIC STREAMING-STYLE BRAND INTRO */}
        {phase === 'splash' && (
          <motion.div
            key="splash-stage"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.05, filter: 'blur(10px)' }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            onClick={() => {
              setPhase('select');
              onSplashComplete();
            }}
            className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 text-center cursor-pointer select-none"
          >
            {/* Expanding luminous ocean & golden rings */}
            <div className="relative flex items-center justify-center">
              <motion.div
                initial={{ scale: 0.45, opacity: 0 }}
                animate={{ scale: [0.6, 1.7], opacity: [0.65, 0] }}
                transition={{ duration: 2.5, ease: [0.16, 1, 0.3, 1] }}
                className="absolute w-44 h-44 rounded-full border-2 border-[#0B8E9A]/70"
              />
              <motion.div
                initial={{ scale: 0.55, opacity: 0 }}
                animate={{ scale: [0.7, 2.05], opacity: [0.45, 0] }}
                transition={{ duration: 2.8, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="absolute w-44 h-44 rounded-full border border-[#FDE047]/60"
              />

              {/* Official El Trucha Crest Slow Reveal */}
              <motion.div
                initial={{ scale: 0.5, opacity: 0, rotate: -18 }}
                animate={{ scale: 1, opacity: 1, rotate: 0 }}
                transition={{ duration: 1.25, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
                className="relative w-36 h-36 sm:w-44 sm:h-44 rounded-full p-1 bg-gradient-to-br from-[#FDE047] via-[#0B8E9A] to-[#E85231] shadow-[0_0_85px_rgba(11,142,154,0.65)]"
              >
                <img
                  src={IMAGES.businessLogo}
                  alt="Logo Cevichería El Trucha"
                  referrerPolicy="no-referrer"
                  className="w-full h-full rounded-full object-cover bg-[#05222B]"
                />
              </motion.div>
            </div>

            {/* Streaming-style dramatic slow title reveal */}
            <motion.h1
              initial={{ opacity: 0, y: 24, letterSpacing: '0.32em' }}
              animate={{ opacity: 1, y: 0, letterSpacing: '0.08em' }}
              transition={{ duration: 1.2, delay: 0.75, ease: [0.16, 1, 0.3, 1] }}
              className="mt-8 font-display text-4xl sm:text-6xl font-extrabold text-[#0B252E] dark:text-white"
            >
              EL TRUCHA
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.95, delay: 1.35, ease: [0.16, 1, 0.3, 1] }}
              className="mt-3 text-xs sm:text-sm font-semibold tracking-[0.22em] text-[#0B8E9A] dark:text-[#FDE047] uppercase"
            >
              Río y Mar en tu Paladar · Huancayo
            </motion.p>

            {/* Sleek unhurried cinematic loading bar */}
            <div className="mt-10 w-48 h-1 rounded-full bg-[#0B252E]/12 dark:bg-white/15 overflow-hidden">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 3.1, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
                style={{ transformOrigin: 'left center' }}
                className="h-full w-full bg-gradient-to-r from-[#0B8E9A] via-[#FDE047] to-[#E85231]"
              />
            </div>

            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.65 }}
              transition={{ duration: 0.8, delay: 2.0 }}
              className="mt-5 text-[11px] font-medium tracking-wider text-[#0B252E]/60 dark:text-white/60"
            >
              Toca para continuar
            </motion.span>
          </motion.div>
        )}

        {/* STAGE 2: FULL-SCREEN MODE SELECTION GATE (FITS 100% IN VIEWPORT) */}
        {phase === 'select' && (
          <motion.div
            key="select-stage"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex-1 min-h-0 flex flex-col max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-3.5 pb-4 sm:py-6"
          >
            {/* Portal Top Bar */}
            <motion.div
              initial={{ opacity: 0, y: -14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
              className="shrink-0 flex items-center justify-between gap-3"
            >
              <button
                type="button"
                onClick={onLogoTap}
                className="flex items-center gap-2.5 sm:gap-3 text-left select-none cursor-pointer focus:outline-none"
              >
                <img
                  src={IMAGES.businessLogo}
                  alt="Logo El Trucha"
                  referrerPolicy="no-referrer"
                  className="w-11 h-11 sm:w-13 sm:h-13 rounded-full object-cover border-2 border-[#FDE047]/70 shadow-[0_6px_22px_rgba(11,142,154,0.45)] bg-[#05222B]"
                />
                <div>
                  <p className="font-display text-base sm:text-xl font-extrabold leading-none tracking-tight text-[#0B252E] dark:text-white">
                    El Trucha
                  </p>
                  <p className="text-[11px] text-[#0B8E9A] dark:text-[#FDE047] font-semibold mt-0.5">
                    Huancayo · Cevichería
                  </p>
                </div>
              </button>

              <div className="flex items-center gap-2">
                <ThemeToggleButton variant="portal" />
                <PWAInstallButton variant="hero" />
              </div>
            </motion.div>

            {/* Centerpiece Mode Selection — Strictly Viewport-Fitted */}
            <div className="flex-1 min-h-0 flex flex-col justify-center py-2.5 sm:py-4">
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.75, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
                className="shrink-0 text-center max-w-xl mx-auto mb-3 sm:mb-5"
              >
                <p className="text-[11px] font-semibold tracking-[0.2em] text-[#0B8E9A] dark:text-[#7CE4EE] uppercase">
                  Bienvenido
                </p>
                <h2 className="mt-1 font-display text-2xl sm:text-4xl lg:text-[2.65rem] font-extrabold tracking-tight text-balance leading-[1.08] text-[#0B252E] dark:text-white">
                  ¿Cómo deseas pedir hoy?
                </h2>

                {/* Compact 2-Branch Selector Pill Bar */}
                <div className="mt-3 inline-flex items-center p-1 rounded-2xl bg-white/80 dark:bg-white/10 backdrop-blur-md border border-[#0B252E]/12 dark:border-white/15 shadow-sm">
                  {branches.map((branch) => {
                    const selected = branch.id === activeBranch.id;
                    return (
                      <button
                        key={branch.id}
                        type="button"
                        onClick={() => selectBranch(branch.id)}
                        className={`min-h-[38px] px-3.5 sm:px-4 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                          selected
                            ? 'bg-[#0B8E9A] text-white shadow-md shadow-[#0B8E9A]/35'
                            : 'text-[#0B252E]/70 hover:text-[#0B252E] dark:text-white/75 dark:hover:text-white'
                        }`}
                      >
                        <MapPin
                          className={`w-3.5 h-3.5 ${
                            selected
                              ? 'text-[#FDE047]'
                              : 'text-[#0B8E9A]/70 dark:text-white/60'
                          }`}
                        />
                        <span>{branch.name}</span>
                      </button>
                    );
                  })}
                </div>
              </motion.div>

              {/* 2 Animated Photo Cards: 50/50 vertical split on mobile, side-by-side centered on desktop */}
              <div className="flex-1 min-h-0 grid grid-cols-1 grid-rows-2 md:grid-cols-2 md:grid-rows-1 gap-3.5 sm:gap-6 max-w-4xl w-full mx-auto max-h-[560px] md:max-h-[380px]">
                {/* OPTION 1: DELIVERY */}
                <motion.button
                  type="button"
                  initial={{ opacity: 0, y: 28, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.8, delay: 0.28, ease: [0.16, 1, 0.3, 1] }}
                  whileHover={{ y: -5, scale: 1.015 }}
                  whileTap={{ scale: 0.985 }}
                  onClick={() => enterDeliveryMode(activeBranch.id)}
                  className="group relative h-full w-full rounded-[1.75rem] sm:rounded-[2rem] overflow-hidden text-left border-2 border-white/15 hover:border-[#E85231] shadow-[0_20px_50px_rgba(0,0,0,0.48)] flex flex-col justify-between p-4 sm:p-7 cursor-pointer transition-colors"
                >
                  <DishImage
                    src={IMAGES.heroCeviche}
                    alt="Pedir Delivery El Trucha"
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000 ease-out"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#04141A]/95 via-[#04141A]/45 to-[#E85231]/20 group-hover:via-[#04141A]/35 transition-colors" />

                  <div className="relative z-10 flex items-center justify-between w-full">
                    <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-2xl bg-[#E85231] text-white flex items-center justify-center shadow-xl shadow-[#E85231]/40 group-hover:scale-105 transition-transform">
                      <Bike className="w-5 h-5 sm:w-7 sm:h-7" />
                    </div>
                    <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/15 backdrop-blur-md flex items-center justify-center text-white group-hover:bg-[#E85231] transition-colors">
                      <ArrowRight className="w-5 h-5 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </div>

                  <div className="relative z-10">
                    <p className="text-[11px] sm:text-xs font-bold tracking-wider text-[#FDE047] uppercase">
                      Desde {activeBranch.name}
                    </p>
                    <h3 className="font-display text-2xl sm:text-4xl font-extrabold text-white mt-0.5 leading-none">
                      Delivery
                    </h3>
                    <p className="text-xs sm:text-sm text-white/85 mt-1.5 font-medium">
                      Canasta · Pago rápido con Yape · WhatsApp
                    </p>
                  </div>
                </motion.button>

                {/* OPTION 2: MESA QR */}
                <motion.button
                  type="button"
                  initial={{ opacity: 0, y: 28, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.8, delay: 0.44, ease: [0.16, 1, 0.3, 1] }}
                  whileHover={{ y: -5, scale: 1.015 }}
                  whileTap={{ scale: 0.985 }}
                  onClick={() => setPhase('tables')}
                  className="group relative h-full w-full rounded-[1.75rem] sm:rounded-[2rem] overflow-hidden text-left border-2 border-white/15 hover:border-[#0B8E9A] shadow-[0_20px_50px_rgba(0,0,0,0.48)] flex flex-col justify-between p-4 sm:p-7 cursor-pointer transition-colors"
                >
                  <DishImage
                    src={IMAGES.trioMarino}
                    alt="Pedir en Mesa QR El Trucha"
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000 ease-out"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#04141A]/95 via-[#04141A]/45 to-[#0B8E9A]/25 group-hover:via-[#04141A]/35 transition-colors" />

                  <div className="relative z-10 flex items-center justify-between w-full">
                    <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-2xl bg-[#0B8E9A] text-white flex items-center justify-center shadow-xl shadow-[#0B8E9A]/40 group-hover:scale-105 transition-transform">
                      <QrCode className="w-5 h-5 sm:w-7 sm:h-7" />
                    </div>
                    <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/15 backdrop-blur-md flex items-center justify-center text-white group-hover:bg-[#0B8E9A] transition-colors">
                      <ArrowRight className="w-5 h-5 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </div>

                  <div className="relative z-10">
                    <p className="text-[11px] sm:text-xs font-bold tracking-wider text-[#7CE4EE] uppercase">
                      En {activeBranch.name}
                    </p>
                    <h3 className="font-display text-2xl sm:text-4xl font-extrabold text-white mt-0.5 leading-none">
                      Mesa QR
                    </h3>
                    <p className="text-xs sm:text-sm text-white/85 mt-1.5 font-medium">
                      {activeBranch.tableOrderingMode === 'direct_kitchen'
                        ? 'Elige tu mesa y pide al instante'
                        : 'Carta digital con fotos y precios'}
                    </p>
                  </div>
                </motion.button>
              </div>
            </div>

          </motion.div>
        )}

        {/* STAGE 3: ANIMATED TABLE QR SELECTOR INSIDE PORTAL */}
        {phase === 'tables' && (
          <motion.div
            key="tables-stage"
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex-1 min-h-0 flex flex-col justify-center max-w-3xl w-full mx-auto px-4 sm:px-6 py-4 sm:py-6 overflow-y-auto"
          >
            <div className="flex items-center justify-between gap-3 mb-3.5 sm:mb-5 shrink-0">
              <button
                type="button"
                onClick={() => setPhase('select')}
                className="min-h-[40px] px-4 rounded-xl bg-white/85 hover:bg-white text-[#0B252E] border border-[#0B252E]/12 dark:border-white/15 dark:bg-white/10 dark:hover:bg-white/20 dark:text-white text-xs font-bold inline-flex items-center gap-2 backdrop-blur-sm transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                Volver
              </button>
              <ThemeToggleButton variant="portal" />
            </div>

            <div className="rounded-3xl bg-white/92 dark:bg-[#062129]/85 backdrop-blur-xl border border-[#0B252E]/12 dark:border-white/15 p-5 sm:p-7 shadow-2xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold tracking-wider text-[#0B8E9A] dark:text-[#7CE4EE] uppercase">
                    {activeBranch.name} · {activeBranch.zone}
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B252E] dark:text-white mt-0.5">
                    ¿En qué mesa estás?
                  </h2>
                  <p className="text-xs sm:text-sm text-[#0B252E]/65 dark:text-white/70 mt-1">
                    Toca el número de tu mesa para abrir la carta.
                  </p>
                </div>

                <div className="inline-flex self-start p-1 rounded-xl bg-[#0B252E]/6 dark:bg-white/10 border border-[#0B252E]/10 dark:border-white/10">
                  {branches.map((branch) => {
                    const selected = branch.id === activeBranch.id;
                    return (
                      <button
                        key={branch.id}
                        type="button"
                        onClick={() => selectBranch(branch.id)}
                        className={`min-h-[34px] px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                          selected
                            ? 'bg-[#0B8E9A] text-white'
                            : 'text-[#0B252E]/70 hover:text-[#0B252E] dark:text-white/70 dark:hover:text-white'
                        }`}
                      >
                        {branch.shortName}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5 grid grid-cols-3 sm:grid-cols-4 gap-2.5 sm:gap-3">
                {tables.map((t, idx) => (
                  <motion.button
                    key={t.tableNumber}
                    type="button"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.22, delay: idx * 0.02 }}
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => enterTableMode(t.tableNumber, activeBranch.id)}
                    className="min-h-[64px] sm:min-h-[72px] rounded-2xl p-3 bg-[#F2F7F8] hover:bg-[#0B8E9A] border border-[#0B252E]/10 hover:border-[#0B8E9A] text-[#0B252E] hover:text-white dark:bg-white/8 dark:hover:bg-[#0B8E9A]/35 dark:border-white/15 dark:hover:border-[#0B8E9A] dark:text-white transition-colors cursor-pointer flex flex-col items-center justify-center text-center group"
                  >
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[#0B8E9A] group-hover:text-white/90 dark:text-[#7CE4EE]">
                      Mesa
                    </span>
                    <span className="font-display text-xl sm:text-2xl font-extrabold leading-none mt-0.5 tabular-nums">
                      {t.tableNumber}
                    </span>
                  </motion.button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
