import { useState } from 'react';
import { motion } from 'framer-motion';
import { HOW_IT_WORKS_BUYER, HOW_IT_WORKS_FREELANCER } from '@/lib/index';
import { staggerContainer, staggerItem } from '@/lib/motion';
import { ShoppingBag, Laptop, CheckCircle2 } from 'lucide-react';

const STEP_ICONS = [ShoppingBag, Laptop, CheckCircle2];
const STEP_COLORS_BUYER = ['#00d4ff', '#c600ff', '#00ffcc'];
const STEP_COLORS_FL = ['#ff6b00', '#c600ff', '#00d4ff'];

export default function HowItWorks() {
  const [tab, setTab] = useState<'buyer'|'freelancer'>('buyer');

  const steps = tab === 'buyer' ? HOW_IT_WORKS_BUYER : HOW_IT_WORKS_FREELANCER;
  const colors = tab === 'buyer' ? STEP_COLORS_BUYER : STEP_COLORS_FL;

  return (
    <section className="py-20 px-6 bg-gradient-to-b from-card to-background">
      <div className="max-w-[1440px] mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium mb-4"
            style={{background:'rgba(0,255,204,0.08)', border:'1px solid rgba(0,255,204,0.25)', color:'#00ffcc'}}>
            <span className="w-1.5 h-1.5 rounded-full inline-block" style={{background:'#00ffcc', animation:'neon-pulse 2s infinite'}} />
            Просто и понятно
          </div>
          <h2 className="text-3xl md:text-4xl font-bold mb-4"
            style={{fontFamily:'Orbitron, sans-serif', color:'#e0e8ff', letterSpacing:'-0.01em'}}>
            Как это работает
          </h2>

          {/* Tab switcher */}
          <div className="inline-flex gap-1 p-1 rounded-xl mt-4"
            style={{background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.08)'}}>
            {[{id:'buyer',label:'Покупателям'},{id:'freelancer',label:'Фрилансерам'}].map(t => (
              <button
                key={t.id}
                onClick={() => setTab(t.id as 'buyer'|'freelancer')}
                className="px-6 py-2 text-sm font-medium rounded-lg transition-all duration-300"
                style={{
                  background: tab===t.id
                    ? t.id==='buyer' ? 'linear-gradient(135deg,#00d4ff,#0099cc)' : 'linear-gradient(135deg,#ff6b00,#cc5500)'
                    : 'transparent',
                  color: tab===t.id ? '#fff' : 'rgba(224,232,255,0.55)',
                  boxShadow: tab===t.id ? '0 4px 14px rgba(0,212,255,0.3)' : 'none',
                  fontFamily:'Inter, sans-serif',
                }}
              >
                {t.label}
              </button>
            ))}
          </div>
        </motion.div>

        {/* Steps */}
        <motion.div
          key={tab}
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 md:grid-cols-3 gap-6 relative"
        >
          {/* Connector line */}
          <div className="hidden md:block absolute top-10 left-[16.666%] right-[16.666%] h-px"
            style={{background:'linear-gradient(90deg, transparent, rgba(0,212,255,0.3), rgba(198,0,255,0.3), transparent)'}} />

          {steps.map((step, i) => {
            const Icon = STEP_ICONS[i];
            const color = colors[i];
            return (
              <motion.div
                key={step.step}
                variants={staggerItem}
                className="relative flex flex-col items-center text-center p-8 rounded-2xl"
                style={{
                  background:'rgba(255,255,255,0.03)',
                  border:'1px solid rgba(255,255,255,0.07)',
                }}
              >
                {/* Glow bg */}
                <div className="absolute inset-0 rounded-2xl pointer-events-none"
                  style={{background:`radial-gradient(ellipse at 50% 0%, ${color}10 0%, transparent 70%)`}} />

                {/* Step number */}
                <div className="relative w-16 h-16 rounded-2xl flex items-center justify-center mb-6"
                  style={{
                    background:`rgba(${hexToRgb(color)},0.1)`,
                    border:`1.5px solid ${color}50`,
                    boxShadow:`0 0 20px ${color}25`,
                  }}>
                  <Icon className="w-7 h-7" style={{color}} />
                  <span
                    className="absolute -top-2 -right-2 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold"
                    style={{
                      background:`linear-gradient(135deg, ${color}, ${color}99)`,
                      color:'#080b10',
                      fontFamily:'Orbitron, sans-serif',
                      boxShadow:`0 0 10px ${color}50`,
                    }}
                  >
                    {step.step}
                  </span>
                </div>

                <h3 className="text-base font-bold mb-3" style={{color:'#e0e8ff', fontFamily:'Inter, sans-serif'}}>
                  {step.title}
                </h3>
                <p className="text-sm leading-relaxed" style={{color:'rgba(224,232,255,0.55)', fontFamily:'Inter, sans-serif'}}>
                  {step.desc}
                </p>
              </motion.div>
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
