import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { SLIDES } from '@/lib/index';
import { springPresets } from '@/lib/motion';
import { IMAGES } from '@/assets/images';

const SLIDE_IMAGES = [
  IMAGES.CYBERPUNK_DARK_FREELANCE_PLATFORM_UI_INT_9,
  IMAGES.NEON_TECHNOLOGY_DIGITAL_WORKSPACE_DARK_T_1,
  IMAGES.CYBERPUNK_DARK_FREELANCE_PLATFORM_UI_INT_5,
];

interface HeroSliderProps {
  onPrimaryAction?: () => void;
  onSecondaryAction?: () => void;
}

export default function HeroSlider({ onPrimaryAction, onSecondaryAction }: HeroSliderProps) {
  const [current, setCurrent] = useState(0);
  const [direction, setDirection] = useState(1);
  const [touchStart, setTouchStart] = useState(0);
  const [touchEnd, setTouchEnd] = useState(0);

  const go = useCallback((idx: number, dir: number) => {
    setDirection(dir);
    setCurrent(idx);
  }, []);

  const prev = () => go((current - 1 + SLIDES.length) % SLIDES.length, -1);
  const next = useCallback(() => go((current + 1) % SLIDES.length, 1), [current, go]);

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStart(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > 50;
    const isRightSwipe = distance < -50;

    if (isLeftSwipe) {
      next();
    }
    if (isRightSwipe) {
      prev();
    }

    setTouchStart(0);
    setTouchEnd(0);
  };

  useEffect(() => {
    const t = setInterval(next, 5500);
    return () => clearInterval(t);
  }, [next]);

  const variants = {
    enter: (d: number) => ({ x: d > 0 ? '100%' : '-100%', opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (d: number) => ({ x: d > 0 ? '-100%' : '100%', opacity: 0 }),
  };

  return (
    <section
      id="hero"
      className="relative w-full h-[580px] md:h-[680px] overflow-hidden"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <div className="absolute inset-0 bg-gradient-to-b from-sky-50/90 via-white to-slate-50" />

      {/* Slide */}
      <AnimatePresence initial={false} custom={direction}>
        <motion.div
          key={current}
          custom={direction}
          variants={variants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.65, ease: [0.22,1,0.36,1] }}
          className="absolute inset-0"
        >
          {/* BG image */}
          <div className="absolute inset-0">
            <img
              src={SLIDE_IMAGES[current]}
              alt=""
              className="w-full h-full object-cover"
              style={{ opacity: 0.3, filter: 'saturate(0.92) brightness(1.04)' }}
            />
            {/* Gradient overlays */}
            <div className="absolute inset-0 bg-gradient-to-br from-white/62 via-white/38 to-slate-100/60" />
            <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at 20% 45%, rgba(14, 165, 233, 0.16) 0%, transparent 60%)' }} />
            <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at 75% 25%, rgba(37, 99, 235, 0.13) 0%, transparent 58%)' }} />
          </div>

          {/* Grid pattern */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundImage:
                'linear-gradient(rgba(148,163,184,0.16) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.16) 1px, transparent 1px)',
              backgroundSize: '64px 64px',
            }}
          />

          {/* Content */}
          <div className="relative h-full flex items-center">
            <div className="max-w-[1440px] mx-auto px-6 w-full">
              <div className="max-w-2xl">
                {/* Badge */}
                <motion.div
                  initial={{ opacity:0, y:20 }}
                  animate={{ opacity:1, y:0 }}
                  transition={{ delay:0.1, ...springPresets.gentle }}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium mb-6 border border-sky-200 bg-sky-50 text-sky-700"
                >
                  <span className="w-1.5 h-1.5 rounded-full inline-block bg-sky-500" />
                  Платформа нового поколения
                </motion.div>

                {/* Title */}
                <motion.h1
                  initial={{ opacity:0, y:30 }}
                  animate={{ opacity:1, y:0 }}
                  transition={{ delay:0.15, ...springPresets.gentle }}
                  className="text-4xl md:text-5xl lg:text-6xl font-bold mb-5 leading-tight text-slate-900"
                  style={{ fontFamily: 'Orbitron, sans-serif', letterSpacing: '-0.02em' }}
                >
                  {SLIDES[current].title}
                </motion.h1>

                {/* Subtitle */}
                <motion.p
                  initial={{ opacity:0, y:20 }}
                  animate={{ opacity:1, y:0 }}
                  transition={{ delay:0.22, ...springPresets.gentle }}
                  className="text-lg mb-10 leading-relaxed text-slate-600"
                  style={{ fontFamily: 'Inter, sans-serif' }}
                >
                  {SLIDES[current].subtitle}
                </motion.p>

                {/* CTA buttons */}
                <motion.div
                  initial={{ opacity:0, y:20 }}
                  animate={{ opacity:1, y:0 }}
                  transition={{ delay:0.3, ...springPresets.gentle }}
                  className="flex flex-wrap gap-4"
                >
                  {/* Разместить заказ */}
                  <button
                    className="px-7 py-3.5 text-sm font-semibold rounded-xl flex items-center gap-2 transition-all duration-300 bg-sky-600 text-white shadow-lg shadow-sky-200 hover:bg-sky-700 hover:-translate-y-0.5"
                    style={{ fontFamily: 'Inter, sans-serif' }}
                    onClick={onPrimaryAction}
                  >
                    <span>Разместить заказ</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>

                  {/* Найти */}
                  <button
                    className="px-7 py-3.5 text-sm font-semibold rounded-xl flex items-center gap-2 transition-all duration-300 bg-white/90 border border-slate-300 text-slate-700 shadow-sm hover:bg-white hover:border-sky-300 hover:text-sky-700 hover:-translate-y-0.5"
                    style={{ fontFamily: 'Inter, sans-serif' }}
                    onClick={onSecondaryAction}
                  >
                    <span>Найти работу</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </motion.div>
              </div>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Navigation arrows */}
      {[{ dir: -1, label: 'Prev', Icon: ChevronLeft, pos: 'left-4 md:left-8' },
        { dir: 1, label: 'Next', Icon: ChevronRight, pos: 'right-4 md:right-8' }].map(({ dir, Icon, pos }) => (
        <button
          key={dir}
          onClick={dir === -1 ? prev : next}
          className={`absolute top-1/2 -translate-y-1/2 ${pos} z-10 w-11 h-11 rounded-full flex items-center justify-center transition-all duration-300 bg-white/90 border border-slate-300 text-slate-700 backdrop-blur-sm shadow-sm hover:bg-white hover:text-sky-700 hover:border-sky-300 max-md:hidden`}
        >
          <Icon className="w-5 h-5" />
        </button>
      ))}

      {/* Dots */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2 z-10">
        {SLIDES.map((_, i) => (
          <button
            key={i}
            onClick={() => go(i, i > current ? 1 : -1)}
            className="transition-all duration-300 rounded-full"
            style={{
              width: i === current ? '28px' : '8px',
              height:'8px',
              background: i === current ? '#0284c7' : 'rgba(148,163,184,0.5)',
            }}
          />
        ))}
      </div>

      {/* Bottom fade */}
      <div className="absolute bottom-0 left-0 right-0 h-20 pointer-events-none bg-gradient-to-b from-transparent to-background" />
    </section>
  );
}
