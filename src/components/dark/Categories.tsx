import { motion } from 'framer-motion';
import {
  Palette, Code2, Building2, FileText, Briefcase, TrendingUp,
  Film, Cog, Monitor, Scale, GraduationCap, Brain
} from 'lucide-react';
import { CATEGORIES } from '@/lib/index';
import { staggerContainer, staggerItem } from '@/lib/motion';

const ICON_MAP: Record<string, React.ElementType> = {
  Palette, Code2, Building2, FileText, Briefcase, TrendingUp,
  Film, Cog, Monitor, Scale, GraduationCap, Brain,
};

const NEON_COLORS = [
  '#00d4ff', '#c600ff', '#00ffcc', '#ff6b00',
  '#0055ff', '#00d4ff', '#ff6b00', '#c600ff',
  '#00ffcc', '#0055ff', '#00d4ff', '#c600ff',
];

export default function Categories() {
  return (
    <section className="py-16 px-6 bg-gradient-to-b from-background to-card">
      <div className="max-w-[1440px] mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium mb-4"
            style={{background:'rgba(0,212,255,0.08)', border:'1px solid rgba(0,212,255,0.2)', color:'#00d4ff'}}>
            <span className="w-1.5 h-1.5 rounded-full inline-block neon-pulse" style={{background:'#00d4ff'}} />
            500+ категорий услуг
          </div>
          <h2 className="text-3xl md:text-4xl font-bold mb-3"
            style={{fontFamily:'Orbitron, sans-serif', color:'#e0e8ff', letterSpacing:'-0.01em'}}>
            Категории работ
          </h2>
          <p className="text-base" style={{color:'rgba(224,232,255,0.5)', fontFamily:'Inter, sans-serif'}}>
            Найдите специалиста в любой области — от дизайна до искусственного интеллекта
          </p>
        </motion.div>

        {/* 12 category cards */}
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.1 }}
          className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4"
        >
          {CATEGORIES.map((cat, i) => {
            const Icon = ICON_MAP[cat.icon] || Code2;
            const color = NEON_COLORS[i];
            return (
              <motion.button
                key={cat.id}
                variants={staggerItem}
                whileHover={{ y: -4, scale: 1.02, transition: { duration: 0.12 } }}
                whileTap={{ scale: 0.97 }}
                className="group flex flex-col items-center gap-3 p-5 rounded-2xl transition-all duration-150 text-center"
                style={{
                  background:'rgba(255,255,255,0.03)',
                  border:'1px solid rgba(255,255,255,0.07)',
                  cursor:'pointer',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.background = `rgba(${hexToRgb(color)},0.07)`;
                  e.currentTarget.style.border = `1px solid ${color}55`;
                  e.currentTarget.style.boxShadow = `0 8px 32px ${color}20, 0 0 0 1px ${color}30`;
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.background = 'rgba(255,255,255,0.03)';
                  e.currentTarget.style.border = '1px solid rgba(255,255,255,0.07)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300 group-hover:neon-pulse"
                  style={{
                    background:`rgba(${hexToRgb(color)},0.1)`,
                    border:`1px solid ${color}40`,
                  }}
                >
                  <Icon
                    className="w-6 h-6 transition-all duration-300"
                    style={{color}}
                  />
                </div>
                <div>
                  <p className="text-xs font-semibold mb-1 leading-tight" style={{color:'#e0e8ff', fontFamily:'Inter, sans-serif'}}>
                    {cat.name}
                  </p>
                  <p className="text-[10px]" style={{color:'rgba(224,232,255,0.4)'}}>
                    {cat.count} услуг
                  </p>
                </div>
              </motion.button>
            );
          })}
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
