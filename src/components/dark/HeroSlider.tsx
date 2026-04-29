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

  const go = useCallback((idx: number, dir: number) => {
    setDirection(dir);
    setCurrent(idx);
  }, []);

  const prev = () => go((current - 1 + SLIDES.length) % SLIDES.length, -1);
  const next = useCallback(() => go((current + 1) % SLIDES.length, 1), [current, go]);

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
    <section id="hero" className="relative w-full h-[580px] md:h-[680px] overflow-hidden" style={{background:'var(--bg-primary)'}}>
      {/* Slide */}
      <div className="absolute inset-0">
        <AnimatePresence initial={false} custom={direction} mode="popLayout">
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
              style={{opacity:0.3, filter:'saturate(0.92) brightness(1.04)'}}
            />
            {/* Gradient overlays */}
            <div className="absolute inset-0 bg-gradient-to-br from-background/62 via-background/38 to-background/60" />
            <div className="absolute inset-0" style={{background:`radial-gradient(ellipse at 20% 45%, rgba(14, 165, 233, 0.16) 0%, transparent 60%)`}} />
            <div className="absolute inset-0" style={{background:`radial-gradient(ellipse at 75% 25%, rgba(37, 99, 235, 0.13) 0%, transparent 58%)`}} />
          </div>

          {/* Grid pattern */}
          <div className="absolute inset-0 pointer-events-none" style={{
            backgroundImage:'linear-gradient(rgba(148,163,184,0.16) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.16) 1px, transparent 1px)',
            backgroundSize:'64px 64px',
          }} />

          {/* Content */}
          <div className="relative h-full flex items-center">
            <div className="max-w-[1440px] mx-auto px-6 w-full">
              <div className="max-w-2xl">
                {/* Badge */}
                <motion.div
                  initial={{ opacity:0, y:20 }}
                  animate={{ opacity:1, y:0 }}
                  transition={{ delay:0.1, ...springPresets.gentle }}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium mb-6"
                  style={{
                    background:'rgba(0,212,255,0.08)',
                    border:'1px solid rgba(0,212,255,0.3)',
                    color:'#00d4ff',
                  }}
                >
                  <span className="w-1.5 h-1.5 rounded-full inline-block neon-pulse" style={{background:'#00d4ff'}} />
                  Платформа нового поколения
                </motion.div>

                {/* Title */}
                <motion.h1
                  initial={{ opacity:0, y:30 }}
                  animate={{ opacity:1, y:0 }}
                  transition={{ delay:0.15, ...springPresets.gentle }}
                  className="text-4xl md:text-5xl lg:text-6xl font-bold mb-5 leading-tight text-slate-900"
                  style={{ fontFamily:'Orbitron, sans-serif', letterSpacing:'-0.02em' }}
                >
                  {SLIDES[current].title}
                </motion.h1>

                {/* Subtitle */}
                <motion.p
                  initial={{ opacity:0, y:20 }}
                  animate={{ opacity:1, y:0 }}
                  transition={{ delay:0.22, ...springPresets.gentle }}
                  className="text-lg mb-10 leading-relaxed"
                  style={{color:'rgba(224,232,255,0.65)', fontFamily:'Inter, sans-serif'}}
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
                    className="px-7 py-3.5 text-sm font-semibold rounded-xl flex items-center gap-2 transition-all duration-300"
                    style={{
                      background:'linear-gradient(135deg, #0055ff 0%, #00d4ff 100%)',
                      color:'#fff',
                      fontFamily:'Inter, sans-serif',
                      boxShadow:'0 4px 24px rgba(0,212,255,0.4), 0 0 0 1px rgba(0,212,255,0.3)',
                    }}
                    onClick={onPrimaryAction}
                    onMouseEnter={e => {
                      e.currentTarget.style.transform = 'translateY(-2px)';
                      e.currentTarget.style.boxShadow = '0 8px 32px rgba(0,212,255,0.6), 0 0 0 1px rgba(0,212,255,0.5)';
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = '0 4px 24px rgba(0,212,255,0.4), 0 0 0 1px rgba(0,212,255,0.3)';
                    }}
                  >
                    <span>Разместить заказ</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>

                  {/* Найти */}
                  <button
                    className="px-7 py-3.5 text-sm font-semibold rounded-xl flex items-center gap-2 transition-all duration-300"
                    style={{
                      background:'linear-gradient(135deg, rgba(0,255,204,0.15) 0%, rgba(0,204,170,0.1) 100%)',
                      border:'1.5px solid rgba(0,255,204,0.45)',
                      color:'#00ffcc',
                      fontFamily:'Inter, sans-serif',
                      boxShadow:'0 0 16px rgba(0,255,204,0.15)',
                    }}
                    onClick={onSecondaryAction}
                    onMouseEnter={e => {
                      e.currentTarget.style.background = 'linear-gradient(135deg, rgba(0,255,204,0.25) 0%, rgba(0,204,170,0.2) 100%)';
                      e.currentTarget.style.boxShadow = '0 0 28px rgba(0,255,204,0.35)';
                      e.currentTarget.style.transform = 'translateY(-2px)';
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.background = 'linear-gradient(135deg, rgba(0,255,204,0.15) 0%, rgba(0,204,170,0.1) 100%)';
                      e.currentTarget.style.boxShadow = '0 0 16px rgba(0,255,204,0.15)';
                      e.currentTarget.style.transform = 'translateY(0)';
                    }}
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
      </div>

      {/* Navigation arrows */}
      {[{ dir: -1, label: 'Prev', Icon: ChevronLeft, pos: 'left-4 md:left-8' },
        { dir: 1, label: 'Next', Icon: ChevronRight, pos: 'right-4 md:right-8' }].map(({ dir, Icon, pos }) => (
        <button
          key={dir}
          onClick={dir === -1 ? prev : next}
          className={`absolute top-1/2 -translate-y-1/2 ${pos} z-10 w-11 h-11 rounded-full flex items-center justify-center transition-all duration-300 max-md:hidden`}
          style={{
            background:'var(--surface-glass)',
            border:'1px solid rgba(0,212,255,0.25)',
            backdropFilter:'blur(8px)',
            color:'rgba(224,232,255,0.8)',
          }}
          onMouseEnter={e => {
            e.currentTarget.style.border = '1px solid rgba(0,212,255,0.6)';
            e.currentTarget.style.boxShadow = '0 0 16px rgba(0,212,255,0.3)';
            e.currentTarget.style.color = '#00d4ff';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.border = '1px solid rgba(0,212,255,0.25)';
            e.currentTarget.style.boxShadow = 'none';
            e.currentTarget.style.color = 'rgba(224,232,255,0.8)';
          }}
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
              background: i === current ? '#00d4ff' : 'rgba(255,255,255,0.2)',
              boxShadow: i === current ? '0 0 10px rgba(0,212,255,0.6)' : 'none',
            }}
          />
        ))}
      </div>

      {/* Bottom fade */}
      <div className="absolute bottom-0 left-0 right-0 h-20 pointer-events-none bg-gradient-to-b from-transparent to-background" />
    </section>
  );
}
