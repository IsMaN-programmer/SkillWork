import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { FOOTER_PAGES, type FooterPageSlug } from '@/lib/index';

function isFooterPageSlug(value: string | undefined): value is FooterPageSlug {
  return !!value && value in FOOTER_PAGES;
}

export default function InfoPage() {
  const { slug } = useParams();
  const page = isFooterPageSlug(slug) ? FOOTER_PAGES[slug] : null;

  if (!page) {
    return (
      <div className="min-h-screen bg-background text-foreground pt-24 px-6 pb-12">
        <div className="max-w-3xl mx-auto rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <p className="text-xs uppercase tracking-wide text-slate-500 mb-3">Skillwork</p>
          <h1 className="text-3xl font-bold text-slate-900 mb-3">Страница не найдена</h1>
          <p className="text-slate-600 mb-6">Ссылка устарела или раздел был перемещен.</p>
          <Link
            to="/"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-sky-600 text-white hover:bg-sky-700 transition-colors"
          >
            Вернуться на главную
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground pt-24 px-6 pb-14">
      <div className="max-w-[1100px] mx-auto">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-sky-700 transition-colors mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          На главную
        </Link>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 md:p-10 shadow-sm overflow-hidden relative">
          <div className="absolute top-0 right-0 w-64 h-64 rounded-full blur-3xl bg-sky-200/30 translate-x-1/3 -translate-y-1/3" />
          <div className="relative">
            <p className="text-xs uppercase tracking-[0.24em] text-sky-700 mb-4" style={{ fontFamily: 'Orbitron, sans-serif' }}>
              {page.section}
            </p>
            <h1 className="text-3xl md:text-5xl font-bold text-slate-900 mb-5" style={{ fontFamily: 'Orbitron, sans-serif', letterSpacing: '-0.03em' }}>
              {page.title}
            </h1>
            <p className="text-lg text-slate-600 leading-relaxed max-w-3xl">
              {page.description}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-8">
              {page.highlights.map((item) => (
                <div key={item} className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700">
                  {item}
                </div>
              ))}
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6 mt-6">
          <main className="space-y-5">
            {page.sections.map((section) => (
              <article key={section.heading} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-xl font-bold text-slate-900 mb-3">{section.heading}</h2>
                <p className="text-slate-600 leading-relaxed">{section.body}</p>
              </article>
            ))}
          </main>

          <aside className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm h-fit">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Короткий план</h2>
            <div className="space-y-3">
              {page.steps.map((step, index) => (
                <div key={step} className="flex gap-3">
                  <span className="w-7 h-7 rounded-full bg-sky-50 border border-sky-200 text-sky-700 flex items-center justify-center text-xs font-bold shrink-0">
                    {index + 1}
                  </span>
                  <p className="text-sm text-slate-600 pt-1">{step}</p>
                </div>
              ))}
            </div>
            <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 flex gap-2">
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
              Информация адаптирована под работу фриланс-платформы Skillwork.
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
