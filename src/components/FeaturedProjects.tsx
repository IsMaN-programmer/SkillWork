import { motion } from 'framer-motion';
import { Star, ExternalLink } from 'lucide-react';
import { PROJECTS } from '@/lib/index';
import { staggerContainer, staggerItem } from '@/lib/motion';

export default function FeaturedProjects() {
  return (
    <section id="featured-projects" className="py-20 px-6 bg-gradient-to-b from-white to-slate-50/70">
      <div className="max-w-[1440px] mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12"
        >
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium mb-4 border border-amber-200 bg-amber-50 text-amber-700">
              <span className="w-1.5 h-1.5 rounded-full inline-block bg-amber-500" />
              Проверенные специалисты
            </div>
            <h2
              className="text-3xl md:text-4xl font-bold text-slate-900"
              style={{fontFamily:'Orbitron, sans-serif', letterSpacing:'-0.01em'}}
            >
              Примеры работ
            </h2>
          </div>
          <button
            className="flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-xl transition-all duration-300 bg-white border border-slate-300 text-slate-700 hover:border-sky-300 hover:text-sky-700"
            style={{
              fontFamily:'Inter, sans-serif',
            }}
          >
            Все проекты
            <ExternalLink className="w-4 h-4" />
          </button>
        </motion.div>

        {/* 6 project cards */}
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.05 }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
        >
          {PROJECTS.map(project => (
            <motion.div
              key={project.id}
              variants={staggerItem}
              whileHover={{ y: -5 }}
              className="group rounded-2xl overflow-hidden transition-all duration-300 cursor-pointer bg-white border border-slate-200 shadow-sm hover:shadow-lg"
              style={{
                backdropFilter:'blur(6px)',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.border = `1px solid ${project.color}40`;
                e.currentTarget.style.boxShadow = `0 14px 34px rgba(15,23,42,0.14), 0 0 0 1px ${project.color}22`;
              }}
              onMouseLeave={e => {
                e.currentTarget.style.border = '1px solid #e2e8f0';
                e.currentTarget.style.boxShadow = '0 1px 2px rgba(15,23,42,0.08)';
              }}
            >
              {/* Preview area */}
              <div className="h-40 relative overflow-hidden bg-slate-50">
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center">
                    <div
                      className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-2"
                      style={{
                        background:`rgba(${hexToRgb(project.color)},0.12)`,
                        border:`1.5px solid ${project.color}40`,
                      }}
                    >
                      <span className="text-2xl">{getCategoryEmoji(project.category)}</span>
                    </div>
                    <span className="text-xs px-2 py-1 rounded-full"
                      style={{
                        background:`rgba(${hexToRgb(project.color)},0.12)`,
                        border:`1px solid ${project.color}35`,
                        color:project.color,
                        fontFamily:'Inter, sans-serif',
                      }}>
                      {project.category}
                    </span>
                  </div>
                </div>
                {/* Corner glow */}
                <div className="absolute top-0 right-0 w-20 h-20 rounded-full blur-3xl pointer-events-none"
                  style={{background:`${project.color}20`, transform:'translate(30%,-30%)'}} />
              </div>

              {/* Content */}
              <div className="p-5">
                <h3 className="text-sm font-semibold mb-3 leading-snug text-slate-900" style={{fontFamily:'Inter, sans-serif'}}>
                  {project.title}
                </h3>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold"
                      style={{
                        background:`linear-gradient(135deg, ${project.color}30, ${project.color}15)`,
                        border:`1px solid ${project.color}40`,
                        color:project.color,
                      }}
                    >
                      {project.author.slice(0,2)}
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-700">{project.author}</p>
                      <p className="text-[10px] text-slate-500">{project.authorRole}</p>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="text-sm font-bold" style={{color:project.color, fontFamily:'Inter, sans-serif'}}>
                      {project.price}
                    </p>
                    <div className="flex items-center gap-1 justify-end">
                      <Star className="w-3 h-3" style={{color:'#f59e0b', fill:'#f59e0b'}} />
                      <span className="text-xs text-slate-600">
                        {project.rating.toFixed(1)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

function getCategoryEmoji(cat: string): string {
  const map: Record<string, string> = {
    'Дизайн': '🎨',
    'IT': '💻',
    'Маркетинг': '📈',
    'Аналитика и ИИ': '🤖',
    'Видео и Анимация': '🎬',
    'Юридические услуги': '⚖️',
  };
  return map[cat] || '✨';
}

function hexToRgb(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `${r},${g},${b}`;
}
