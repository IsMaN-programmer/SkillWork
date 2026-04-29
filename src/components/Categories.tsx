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

const CATEGORY_COLORS = [
  '#0284c7', '#7c3aed', '#0f766e', '#ea580c',
  '#2563eb', '#0891b2', '#b45309', '#6d28d9',
  '#0d9488', '#334155', '#4f46e5', '#0369a1',
];

export default function Categories() {
  return (
    <section id="categories" className="py-16 px-6 bg-gradient-to-b from-white via-sky-50/35 to-slate-50/60">
      <div className="max-w-[1440px] mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium mb-4 border border-sky-200 bg-sky-50 text-sky-700">
            <span className="w-1.5 h-1.5 rounded-full inline-block bg-sky-500" />
            500+ категорий услуг
          </div>
          <h2
            className="text-3xl md:text-4xl font-bold mb-3 text-slate-900"
            style={{ fontFamily: 'Orbitron, sans-serif', letterSpacing: '-0.01em' }}
          >
            Категории работ
          </h2>
          <p className="text-base text-slate-600" style={{ fontFamily: 'Inter, sans-serif' }}>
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
            const color = CATEGORY_COLORS[i];
            return (
              <motion.button
                key={cat.id}
                variants={staggerItem}
                whileHover={{ y: -4, scale: 1.02, transition: { duration: 0.12 } }}
                whileTap={{ scale: 0.97 }}
                className="group flex flex-col items-center gap-3 p-5 rounded-2xl transition-all duration-150 text-center bg-white/90 border border-slate-200 shadow-sm hover:shadow-lg"
                style={{
                  cursor:'pointer',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.border = `1px solid ${color}44`;
                  e.currentTarget.style.boxShadow = `0 10px 28px rgba(${hexToRgb(color)},0.14)`;
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.border = '1px solid #e2e8f0';
                  e.currentTarget.style.boxShadow = '0 1px 2px rgba(15,23,42,0.08)';
                }}
              >
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300"
                  style={{
                    background:`rgba(${hexToRgb(color)},0.14)`,
                    border:`1px solid ${color}38`,
                  }}
                >
                  <Icon
                    className="w-6 h-6 transition-all duration-300"
                    style={{color}}
                  />
                </div>
                <div>
                  <p className="text-xs font-semibold mb-1 leading-tight text-slate-800" style={{ fontFamily:'Inter, sans-serif' }}>
                    {cat.name}
                  </p>
                  <p className="text-[10px] text-slate-500">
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
