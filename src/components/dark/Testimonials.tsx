import { motion } from 'framer-motion';
import { Star, Quote } from 'lucide-react';
import { TESTIMONIALS } from '@/lib/index';
import { staggerContainer, staggerItem } from '@/lib/motion';

const AVATAR_COLORS = ['#00d4ff', '#c600ff', '#00ffcc', '#ff6b00'];

interface TestimonialsProps {
  onPrimaryAction?: () => void;
  onSecondaryAction?: () => void;
}

export default function Testimonials({ onPrimaryAction, onSecondaryAction }: TestimonialsProps) {
  return (
    <section className="py-20 px-6 bg-gradient-to-b from-background to-card">
      <div className="max-w-[1440px] mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-14"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium mb-4"
            style={{background:'rgba(0,255,204,0.08)', border:'1px solid rgba(0,255,204,0.25)', color:'#00ffcc'}}>
            <span className="w-1.5 h-1.5 rounded-full inline-block" style={{background:'#00ffcc', animation:'neon-pulse 2s infinite'}} />
            Отзывы пользователей
          </div>
          <h2 className="text-3xl md:text-4xl font-bold"
            style={{fontFamily:'Orbitron, sans-serif', color:'#e0e8ff', letterSpacing:'-0.01em'}}>
            Нам доверяют
          </h2>
        </motion.div>

        {/* 4 testimonial cards */}
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.05 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5"
        >
          {TESTIMONIALS.map((t, i) => {
            const color = AVATAR_COLORS[i];
            return (
              <motion.div
                key={t.id}
                variants={staggerItem}
                className="rounded-2xl p-6 relative overflow-hidden transition-all duration-300"
                style={{
                  background:'rgba(255,255,255,0.03)',
                  border:'1px solid rgba(255,255,255,0.07)',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.border = `1px solid ${color}35`;
                  e.currentTarget.style.background = `rgba(${hexToRgb(color)},0.04)`;
                  e.currentTarget.style.boxShadow = `0 12px 32px rgba(0,0,0,0.25), 0 0 20px ${color}12`;
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.border = '1px solid rgba(255,255,255,0.07)';
                  e.currentTarget.style.background = 'rgba(255,255,255,0.03)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                {/* Quote icon */}
                <Quote
                  className="absolute top-4 right-4 w-8 h-8 opacity-10"
                  style={{color}}
                />

                {/* Stars */}
                <div className="flex gap-0.5 mb-4">
                  {Array.from({length: t.rating}).map((_, j) => (
                    <Star key={j} className="w-3.5 h-3.5" style={{color:'#ff8c00', fill:'#ff8c00'}} />
                  ))}
                </div>

                {/* Text */}
                <p className="text-sm leading-relaxed mb-6"
                  style={{color:'rgba(224,232,255,0.7)', fontFamily:'Inter, sans-serif', fontStyle:'italic'}}>
                  "{t.text}"
                </p>

                {/* Author */}
                <div className="flex items-center gap-3">
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                    style={{
                      background:`linear-gradient(135deg, ${color}25, ${color}12)`,
                      border:`1.5px solid ${color}50`,
                      color,
                      fontFamily:'Orbitron, sans-serif',
                    }}
                  >
                    {t.avatar}
                  </div>
                  <div>
                    <p className="text-xs font-semibold" style={{color:'#e0e8ff', fontFamily:'Inter, sans-serif'}}>{t.author}</p>
                    <p className="text-[10px]" style={{color:'rgba(224,232,255,0.45)'}}>{t.role}</p>
                  </div>
                </div>

                {/* Bottom accent line */}
                <div className="absolute bottom-0 left-0 right-0 h-0.5 rounded-b-2xl"
                  style={{background:`linear-gradient(90deg, transparent, ${color}40, transparent)`}} />
              </motion.div>
            );
          })}
        </motion.div>

        {/* CTA Banner */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2, duration: 0.7 }}
          className="mt-16 rounded-2xl p-10 relative overflow-hidden text-center"
          style={{
            background:'linear-gradient(135deg, rgba(0,85,255,0.15) 0%, rgba(0,212,255,0.1) 50%, rgba(198,0,255,0.12) 100%)',
            border:'1px solid rgba(0,212,255,0.2)',
          }}
        >
          <div className="absolute inset-0 pointer-events-none"
            style={{
              backgroundImage:'linear-gradient(rgba(0,212,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(0,212,255,0.03) 1px, transparent 1px)',
              backgroundSize:'40px 40px',
            }} />
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-32 blur-3xl pointer-events-none"
            style={{background:'rgba(0,212,255,0.12)'}} />

          <h3 className="text-2xl md:text-3xl font-bold mb-3 relative"
            style={{
              fontFamily:'Orbitron, sans-serif',
              background:'linear-gradient(135deg, #ffffff 0%, #00d4ff 100%)',
              WebkitBackgroundClip:'text',
              WebkitTextFillColor:'transparent',
            }}>
            Готовы начать работать?
          </h3>
          <p className="text-base mb-8 relative" style={{color:'rgba(224,232,255,0.6)', fontFamily:'Inter, sans-serif'}}>
            Присоединяйтесь к 240 000+ фрилансеров и заказчиков платформы Skillwork
          </p>
          <div className="flex flex-wrap justify-center gap-4 relative">
            <button
              type="button"
              onClick={onPrimaryAction}
              className="px-8 py-3.5 text-sm font-semibold rounded-xl transition-all duration-300"
              style={{
                background:'linear-gradient(135deg, #0055ff 0%, #00d4ff 100%)',
                color:'#fff',
                fontFamily:'Inter, sans-serif',
                boxShadow:'0 4px 24px rgba(0,212,255,0.4)',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 8px 32px rgba(0,212,255,0.6)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 24px rgba(0,212,255,0.4)';
              }}
            >
              Разместить заказ
            </button>
            <button
              type="button"
              onClick={onSecondaryAction}
              className="px-8 py-3.5 text-sm font-semibold rounded-xl transition-all duration-300"
              style={{
                background:'linear-gradient(135deg, rgba(198,0,255,0.2) 0%, rgba(119,0,204,0.15) 100%)',
                border:'1.5px solid rgba(198,0,255,0.45)',
                color:'#d966ff',
                fontFamily:'Inter, sans-serif',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background = 'linear-gradient(135deg, rgba(198,0,255,0.3) 0%, rgba(119,0,204,0.25) 100%)';
                e.currentTarget.style.boxShadow = '0 0 24px rgba(198,0,255,0.35)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = 'linear-gradient(135deg, rgba(198,0,255,0.2) 0%, rgba(119,0,204,0.15) 100%)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              Стать фрилансером
            </button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function hexToRgb(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `${r},${g},${b}`;
}
