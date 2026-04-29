import { Link } from 'react-router-dom';
import { FOOTER_LINK_GROUPS } from '@/lib/index';

export default function Footer() {
  return (
    <footer
      id="footer"
      className="pt-16 pb-8 px-6"
      style={{
        background:'linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%)',
        borderTop:'1px solid #dbe6f2',
      }}
    >
      <div className="max-w-[1440px] mx-auto">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-8 mb-12">
          {/* Logo & description col */}
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <div className="relative w-8 h-8" style={{borderRadius:'8px', background:'rgba(2,132,199,0.08)', border:'1.5px solid rgba(2,132,199,0.32)'}}>
                <div className="absolute inset-0 flex items-center justify-center">
                  <svg width="18" height="18" viewBox="0 0 22 22" fill="none">
                    <path d="M3 11 L8 6 L13 11 L8 16 Z" stroke="#0284c7" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M9 11 L14 6 L19 11 L14 16 Z" stroke="#0f766e" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity="0.75"/>
                  </svg>
                </div>
              </div>
              <span
                className="text-lg font-bold tracking-widest"
                style={{
                  fontFamily:'Orbitron, sans-serif',
                  background:'linear-gradient(90deg, #0284c7, #0f766e)',
                  WebkitBackgroundClip:'text',
                  WebkitTextFillColor:'transparent',
                  letterSpacing:'0.1em',
                }}
              >
                SKILLWORK
              </span>
            </div>
            <p className="text-sm leading-relaxed mb-5" style={{color:'#64748b', fontFamily:'Inter, sans-serif', maxWidth:'260px'}}>
              Платформа, соединяющая таланты и проекты в цифровом пространстве будущего
            </p>

            {/* Social links */}
            <div className="flex gap-2">
              {['TG', 'VK', 'YT', 'IN'].map((s, i) => {
                const colors = ['#0284c7', '#7c3aed', '#ea580c', '#0f766e'];
                return (
                  <button
                    key={s}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-[10px] font-bold transition-all duration-300"
                    style={{
                      background:'#ffffff',
                      border:'1px solid #cbd5e1',
                      color:'#64748b',
                      fontFamily:'Orbitron, sans-serif',
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.background = `rgba(${hexToRgb(colors[i])},0.08)`;
                      e.currentTarget.style.border = `1px solid ${colors[i]}38`;
                      e.currentTarget.style.color = colors[i];
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.background = '#ffffff';
                      e.currentTarget.style.border = '1px solid #cbd5e1';
                      e.currentTarget.style.color = '#64748b';
                    }}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Link columns */}
          {Object.entries(FOOTER_LINK_GROUPS).map(([section, items]) => (
            <div key={section}>
              <h4
                className="text-xs font-semibold mb-4 tracking-wider uppercase"
                style={{
                  color:'#0369a1',
                  fontFamily:'Orbitron, sans-serif',
                  letterSpacing:'0.1em',
                }}
              >
                {section}
              </h4>
              <ul className="space-y-2.5">
                {items.map(item => (
                  <li key={item.slug}>
                    <Link
                      to={`/info/${item.slug}`}
                      className="text-sm transition-all duration-200 block"
                      style={{color:'#475569', fontFamily:'Inter, sans-serif'}}
                      onMouseEnter={e => {
                        e.currentTarget.style.color = '#0284c7';
                        e.currentTarget.style.transform = 'translateX(2px)';
                      }}
                      onMouseLeave={e => {
                        e.currentTarget.style.color = '#475569';
                        e.currentTarget.style.transform = 'translateX(0)';
                      }}
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div
          className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-8"
          style={{borderTop:'1px solid #cbd5e1'}}
        >
          <p className="text-xs" style={{color:'#64748b', fontFamily:'Inter, sans-serif'}}>
            © 2026 Skillwork. Все права защищены.
          </p>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full inline-block" style={{background:'#0f766e'}} />
              <span className="text-xs" style={{color:'#64748b', fontFamily:'Inter, sans-serif'}}>
                Все системы работают
              </span>
            </div>
          </div>
          <div className="flex gap-4">
            {['Конфиденциальность', 'Условия'].map(t => (
              <a
                key={t}
                href="#"
                className="text-xs transition-colors duration-200"
                style={{color:'#64748b', fontFamily:'Inter, sans-serif'}}
                onMouseEnter={e => (e.currentTarget.style.color = '#0284c7')}
                onMouseLeave={e => (e.currentTarget.style.color = '#64748b')}
              >
                {t}
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}

function hexToRgb(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `${r},${g},${b}`;
}
