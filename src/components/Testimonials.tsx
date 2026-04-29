import { motion } from 'framer-motion';
import { Star, Quote } from 'lucide-react';
import { TESTIMONIALS } from '@/lib/index';
import { staggerContainer, staggerItem } from '@/lib/motion';

const AVATAR_COLORS = ['#0284c7', '#7c3aed', '#0f766e', '#ea580c'];

interface TestimonialsProps {
  onPrimaryAction?: () => void;
  onSecondaryAction?: () => void;
}

export default function Testimonials({ onPrimaryAction, onSecondaryAction }: TestimonialsProps) {
  return (
    <section id="testimonials" className="py-20 px-6 bg-gradient-to-b from-white to-slate-50/80">
      <div className="max-w-[1440px] mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-14"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium mb-4 border border-teal-200 bg-teal-50 text-teal-700">
            <span className="w-1.5 h-1.5 rounded-full inline-block bg-teal-500" />
            Отзывы пользователей
          </div>
          <h2
            className="text-3xl md:text-4xl font-bold text-slate-900"
            style={{fontFamily:'Orbitron, sans-serif', letterSpacing:'-0.01em'}}
          >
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
                className="rounded-2xl p-6 relative overflow-hidden transition-all duration-300 bg-white border border-slate-200 shadow-sm"
                style={{
                  backdropFilter:'blur(6px)',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.border = `1px solid ${color}35`;
                  e.currentTarget.style.background = '#ffffff';
                  e.currentTarget.style.boxShadow = `0 12px 30px rgba(15,23,42,0.12), 0 0 0 1px ${color}22`;
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.border = '1px solid #e2e8f0';
                  e.currentTarget.style.background = '#ffffff';
                  e.currentTarget.style.boxShadow = '0 1px 2px rgba(15,23,42,0.08)';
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
                    <Star key={j} className="w-3.5 h-3.5" style={{color:'#f59e0b', fill:'#f59e0b'}} />
                  ))}
                </div>

                {/* Text */}
                <p className="text-sm leading-relaxed mb-6"
                  style={{color:'#475569', fontFamily:'Inter, sans-serif', fontStyle:'italic'}}>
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
                    <p className="text-xs font-semibold" style={{color:'#0f172a', fontFamily:'Inter, sans-serif'}}>{t.author}</p>
                    <p className="text-[10px]" style={{color:'#64748b'}}>{t.role}</p>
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
            background:'linear-gradient(135deg, rgba(2,132,199,0.1) 0%, rgba(14,165,233,0.08) 45%, rgba(124,58,237,0.08) 100%)',
            border:'1px solid rgba(56,189,248,0.35)',
          }}
        >
          <div className="absolute inset-0 pointer-events-none"
            style={{
              backgroundImage:'linear-gradient(rgba(148,163,184,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.12) 1px, transparent 1px)',
              backgroundSize:'40px 40px',
            }} />
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-32 blur-3xl pointer-events-none"
            style={{background:'rgba(2,132,199,0.14)'}} />

          <h3 className="text-2xl md:text-3xl font-bold mb-3 relative"
            style={{
              fontFamily:'Orbitron, sans-serif',
              background:'linear-gradient(135deg, #0f172a 0%, #0369a1 100%)',
              WebkitBackgroundClip:'text',
              WebkitTextFillColor:'transparent',
            }}>
            Готовы начать работать?
          </h3>
          <p className="text-base mb-8 relative" style={{color:'#475569', fontFamily:'Inter, sans-serif'}}>
            Присоединяйтесь к 240 000+ фрилансеров и заказчиков платформы Skillwork
          </p>
          <div className="flex flex-wrap justify-center gap-4 relative">
            <button
              type="button"
              onClick={onPrimaryAction}
              className="px-8 py-3.5 text-sm font-semibold rounded-xl transition-all duration-300 bg-sky-600 text-white hover:bg-sky-700"
              style={{
                fontFamily:'Inter, sans-serif',
                boxShadow:'0 8px 20px rgba(2,132,199,0.28)',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 10px 26px rgba(2,132,199,0.34)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 8px 20px rgba(2,132,199,0.28)';
              }}
            >
              Разместить заказ
            </button>
            <button
              type="button"
              onClick={onSecondaryAction}
              className="px-8 py-3.5 text-sm font-semibold rounded-xl transition-all duration-300"
              style={{
                background:'linear-gradient(135deg, rgba(124,58,237,0.12) 0%, rgba(79,70,229,0.1) 100%)',
                border:'1.5px solid rgba(124,58,237,0.32)',
                color:'#6d28d9',
                fontFamily:'Inter, sans-serif',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background = 'linear-gradient(135deg, rgba(124,58,237,0.2) 0%, rgba(79,70,229,0.16) 100%)';
                e.currentTarget.style.boxShadow = '0 8px 20px rgba(124,58,237,0.22)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = 'linear-gradient(135deg, rgba(124,58,237,0.12) 0%, rgba(79,70,229,0.1) 100%)';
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
