import { motion } from 'framer-motion';
import { Users, CheckCircle, LayoutGrid, Globe, TrendingUp } from 'lucide-react';
import { STATS } from '@/lib/index';
import { staggerContainer, staggerItem } from '@/lib/motion';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const ICON_MAP: Record<string, React.ElementType> = {
  Users, CheckCircle, Grid3x3: LayoutGrid, Globe, TrendingUp,
};

const chartData = [
  { month: 'Янв', orders: 12400, freelancers: 8200 },
  { month: 'Фев', orders: 14800, freelancers: 9600 },
  { month: 'Мар', orders: 18200, freelancers: 11800 },
  { month: 'Апр', orders: 16900, freelancers: 13200 },
  { month: 'Май', orders: 22100, freelancers: 15400 },
  { month: 'Июн', orders: 26400, freelancers: 18900 },
  { month: 'Июл', orders: 29800, freelancers: 20100 },
  { month: 'Авг', orders: 32500, freelancers: 22800 },
  { month: 'Сен', orders: 35100, freelancers: 25300 },
  { month: 'Окт', orders: 38900, freelancers: 27600 },
  { month: 'Ноя', orders: 42200, freelancers: 30100 },
  { month: 'Дек', orders: 48600, freelancers: 33400 },
];

const NEON_COLORS = ['#00d4ff', '#c600ff', '#00ffcc', '#ff6b00'];

export default function Stats() {
  return (
    <section className="py-20 px-6" style={{background:'#0a0f1e'}}>
      <div className="max-w-[1440px] mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-14"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium mb-4"
            style={{background:'rgba(198,0,255,0.08)', border:'1px solid rgba(198,0,255,0.25)', color:'#c600ff'}}>
            <span className="w-1.5 h-1.5 rounded-full inline-block" style={{background:'#c600ff', animation:'neon-pulse 2s infinite'}} />
            Данные в реальном времени
          </div>
          <h2 className="text-3xl md:text-4xl font-bold mb-3"
            style={{fontFamily:'Orbitron, sans-serif', color:'#e0e8ff', letterSpacing:'-0.01em'}}>
            Skillwork в цифрах
          </h2>
          <p className="text-base" style={{color:'rgba(224,232,255,0.5)', fontFamily:'Inter, sans-serif'}}>
            Тысячи сделок каждый день — платформа, которой доверяют
          </p>
        </motion.div>

        {/* Stat cards */}
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="grid grid-cols-2 lg:grid-cols-4 gap-5 mb-14"
        >
          {STATS.map((stat, i) => {
            const Icon = ICON_MAP[stat.icon] || TrendingUp;
            const color = NEON_COLORS[i];
            return (
              <motion.div
                key={stat.label}
                variants={staggerItem}
                className="rounded-2xl p-6 relative overflow-hidden"
                style={{
                  background:'rgba(255,255,255,0.03)',
                  border:'1px solid rgba(255,255,255,0.07)',
                }}
              >
                <div
                  className="absolute top-0 right-0 w-24 h-24 rounded-full blur-3xl pointer-events-none"
                  style={{background:`${color}12`, transform:'translate(30%,-30%)'}}
                />
                <div className="w-11 h-11 rounded-xl flex items-center justify-center mb-4"
                  style={{background:`rgba(${hexToRgb(color)},0.12)`, border:`1px solid ${color}35`}}>
                  <Icon className="w-5 h-5" style={{color}} />
                </div>
                <p className="text-2xl md:text-3xl font-bold mb-1"
                  style={{
                    fontFamily:'Orbitron, sans-serif',
                    background:`linear-gradient(135deg, #fff 0%, ${color} 100%)`,
                    WebkitBackgroundClip:'text',
                    WebkitTextFillColor:'transparent',
                  }}>
                  {stat.value}
                </p>
                <p className="text-sm" style={{color:'rgba(224,232,255,0.55)', fontFamily:'Inter, sans-serif'}}>
                  {stat.label}
                </p>
              </motion.div>
            );
          })}
        </motion.div>

        {/* Chart */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
          className="rounded-2xl p-6 md:p-8"
          style={{
            background:'rgba(255,255,255,0.02)',
            border:'1px solid rgba(0,212,255,0.1)',
          }}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <div>
              <h3 className="text-lg font-semibold mb-1" style={{fontFamily:'Orbitron, sans-serif', color:'#e0e8ff', fontSize:'1rem'}}>
                Динамика роста платформы
              </h3>
              <p className="text-sm" style={{color:'rgba(224,232,255,0.45)', fontFamily:'Inter, sans-serif'}}>2025 — еженедельная статистика</p>
            </div>
            <div className="flex items-center gap-5">
              <div className="flex items-center gap-2">
                <span className="w-3 h-1 rounded-full inline-block" style={{background:'#00d4ff'}} />
                <span className="text-xs" style={{color:'rgba(224,232,255,0.6)'}}>Заказы</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-1 rounded-full inline-block" style={{background:'#c600ff'}} />
                <span className="text-xs" style={{color:'rgba(224,232,255,0.6)'}}>Фрилансеры</span>
              </div>
            </div>
          </div>

          <div style={{height:'240px'}}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{top:5, right:10, left:0, bottom:0}}>
                <defs>
                  <linearGradient id="gOrders" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00d4ff" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#00d4ff" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gFreelancers" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#c600ff" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#c600ff" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="month" tick={{fill:'rgba(224,232,255,0.4)', fontSize:11}} axisLine={false} tickLine={false} />
                <YAxis tick={{fill:'rgba(224,232,255,0.4)', fontSize:11}} axisLine={false} tickLine={false} tickFormatter={v => `${(v/1000).toFixed(0)}k`} />
                <Tooltip
                  contentStyle={{
                    background:'rgba(12,16,28,0.95)',
                    border:'1px solid rgba(0,212,255,0.25)',
                    borderRadius:'12px',
                    color:'#e0e8ff',
                    fontSize:'12px',
                    fontFamily:'Inter, sans-serif',
                  }}
                />
                <Area type="monotone" dataKey="orders" stroke="#00d4ff" strokeWidth={2} fill="url(#gOrders)" dot={false} />
                <Area type="monotone" dataKey="freelancers" stroke="#c600ff" strokeWidth={2} fill="url(#gFreelancers)" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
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
