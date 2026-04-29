import { motion } from 'framer-motion';
import { Star, ExternalLink } from 'lucide-react';
import { PROJECTS } from '@/lib/index';
import { staggerContainer, staggerItem } from '@/lib/motion';

export default function FeaturedProjects() {
  return (
    <section className="py-20 px-6 bg-background">
      <div className="max-w-[1440px] mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12"
        >
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium mb-4"
              style={{background:'rgba(255,107,0,0.08)', border:'1px solid rgba(255,107,0,0.25)', color:'#ff8c00'}}>
              <span className="w-1.5 h-1.5 rounded-full inline-block" style={{background:'#ff8c00', animation:'neon-pulse 2s infinite'}} />
              Проверенные специалисты
            </div>
            <h2 className="text-3xl md:text-4xl font-bold"
              style={{fontFamily:'Orbitron, sans-serif', color:'#e0e8ff', letterSpacing:'-0.01em'}}>
              Примеры работ
            </h2>
          </div>
          <button
            className="flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-xl transition-all duration-300"
            style={{
              background:'rgba(255,255,255,0.04)',
              border:'1px solid rgba(255,255,255,0.1)',
              color:'rgba(224,232,255,0.7)',
              fontFamily:'Inter, sans-serif',
            }}
            onMouseEnter={e => {
              e.currentTarget.style.border = '1px solid rgba(0,212,255,0.35)';
              e.currentTarget.style.color = '#00d4ff';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.border = '1px solid rgba(255,255,255,0.1)';
              e.currentTarget.style.color = 'rgba(224,232,255,0.7)';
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
              className="group rounded-2xl overflow-hidden transition-all duration-300 cursor-pointer"
              style={{
                background:'rgba(255,255,255,0.03)',
                border:'1px solid rgba(255,255,255,0.07)',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.border = `1px solid ${project.color}40`;
                e.currentTarget.style.boxShadow = `0 16px 40px rgba(0,0,0,0.3), 0 0 24px ${project.color}18`;
              }}
              onMouseLeave={e => {
                e.currentTarget.style.border = '1px solid rgba(255,255,255,0.07)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              {/* Preview area */}
              <div className="h-40 relative overflow-hidden bg-card/50">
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
                <h3 className="text-sm font-semibold mb-3 leading-snug" style={{color:'#e0e8ff', fontFamily:'Inter, sans-serif'}}>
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
                      <p className="text-xs font-medium" style={{color:'rgba(224,232,255,0.8)'}}>{project.author}</p>
                      <p className="text-[10px]" style={{color:'rgba(224,232,255,0.4)'}}>{project.authorRole}</p>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="text-sm font-bold" style={{color:project.color, fontFamily:'Inter, sans-serif'}}>
                      {project.price}
                    </p>
                    <div className="flex items-center gap-1 justify-end">
                      <Star className="w-3 h-3" style={{color:'#ff8c00', fill:'#ff8c00'}} />
                      <span className="text-xs" style={{color:'rgba(224,232,255,0.6)'}}>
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
