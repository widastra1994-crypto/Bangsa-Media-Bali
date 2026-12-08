import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Calendar } from 'lucide-react'
import { useDisplayContent, useLanguage } from '../context/LanguageContext'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import FloatingAssistant from '../components/FloatingAssistant'
import { fun } from '../lib/funColors'

function formatDate(dateStr) {
  try {
    return new Date(dateStr).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
  } catch {
    return dateStr
  }
}

export default function BlogListPage() {
  const { content } = useDisplayContent()
  const { lang } = useLanguage()
  const { blog } = content

  return (
    <div className="min-h-screen bg-site-gradient text-slate-700">
      <Navbar />
      <main className="pb-20 pt-32 lg:pb-28 lg:pt-40">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <Link to="/" className="mb-6 inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3.5 py-1.5 text-sm font-semibold text-violet-700 shadow-sm ring-1 ring-violet-100 transition hover:-translate-x-0.5">
            <ArrowLeft size={16} /> {lang === 'en' ? 'Back to Home' : 'Kembali ke Beranda'}
          </Link>

          <div className="mx-auto max-w-2xl text-center">
            <span className="section-eyebrow">{blog.eyebrow}</span>
            <h1 className="mt-5 text-3xl font-bold text-ink sm:text-4xl">{blog.title}</h1>
            <span className="fun-bar" />
            <p className="mt-4 text-slate-600">{blog.description}</p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
            {blog.items.map((post, i) => (
              <Link
                key={post.id}
                to={`/blog/${post.slug}`}
                className="group relative overflow-hidden rounded-2xl border bg-white/80 shadow-card transition-all duration-300 hover:-translate-y-1.5"
                style={{ borderColor: fun(i).bg, background: `linear-gradient(180deg, #ffffff 55%, ${fun(i).bg})` }}
              >
                <span className="absolute inset-x-0 top-0 z-10 h-1.5" style={{ background: fun(i).fg }} />
                {post.coverImage && (
                  <div className="relative h-44 overflow-hidden">
                    <img
                      src={post.coverImage}
                      alt={post.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      onError={(e) => e.currentTarget.remove()}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900/30 via-transparent to-transparent" />
                    {post.tags?.[0] && (
                      <span className="absolute left-3 top-4 rounded-full px-2.5 py-1 text-[10px] font-bold text-white shadow" style={{ background: fun(i).solid }}>
                        {post.tags[0]}
                      </span>
                    )}
                  </div>
                )}
                <div className="p-6">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                    <Calendar size={12} style={{ color: fun(i).fg }} /> {formatDate(post.date)}
                  </div>
                  <h2 className="mt-3 text-base font-bold text-ink transition-colors ">{post.title}</h2>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600">{post.excerpt}</p>
                  {post.tags?.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {post.tags.map((tag, ti) => (
                        <span key={tag} className="rounded-full px-2.5 py-1 text-[10px] font-semibold" style={{ background: fun(i + ti + 1).bg, color: fun(i + ti + 1).text }}>
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                  <span className="mt-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all group-hover:gap-2.5" style={{ background: fun(i).solid, color: '#fff' }}>
                    {blog.readMoreLabel} <ArrowRight size={13} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </main>
      <Footer />
      <FloatingAssistant />
    </div>
  )
}
