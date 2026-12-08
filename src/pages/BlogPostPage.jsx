import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Calendar, User } from 'lucide-react'
import { useDisplayContent } from '../context/LanguageContext'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import FloatingAssistant from '../components/FloatingAssistant'
import { PALETTE, fun } from '../lib/funColors'

function formatDate(dateStr) {
  try {
    return new Date(dateStr).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
  } catch {
    return dateStr
  }
}

export default function BlogPostPage() {
  const { slug } = useParams()
  const { content } = useDisplayContent()
  const { blog } = content
  const post = blog.items.find((p) => p.slug === slug)

  if (!post) {
    return (
      <div className="min-h-screen bg-site-gradient text-slate-700">
        <Navbar />
        <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-5 text-center">
          <p className="text-2xl font-bold text-ink">Article not found / Artikel tidak ditemukan</p>
          <Link to="/blog" className="btn-primary">
            <ArrowLeft size={16} /> {blog.backLabel}
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-site-gradient text-slate-700">
      <Navbar />
      <main className="pb-20 pt-32 lg:pb-28 lg:pt-40">
        <article className="mx-auto max-w-3xl px-5 lg:px-8">
          <Link to="/blog" className="mb-6 inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3.5 py-1.5 text-sm font-semibold text-violet-700 shadow-sm ring-1 ring-violet-100 transition hover:-translate-x-0.5">
            <ArrowLeft size={16} /> {blog.backLabel}
          </Link>

          {post.tags?.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {post.tags.map((tag, ti) => (
                <span key={tag} className="rounded-full px-2.5 py-1 text-[11px] font-semibold" style={{ background: fun(ti).bg, color: fun(ti).text }}>
                  {tag}
                </span>
              ))}
            </div>
          )}

          <h1 className="mt-4 text-3xl font-bold leading-tight text-ink [overflow-wrap:anywhere] sm:text-4xl">{post.title}</h1>
          <span className="fun-bar !mx-0" />

          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="flex items-center gap-1.5 rounded-full px-3 py-1" style={{ background: PALETTE.violet.bg, color: PALETTE.violet.fg }}>
              <User size={13} /> {post.author}
            </span>
            <span className="flex items-center gap-1.5 rounded-full px-3 py-1" style={{ background: PALETTE.pink.bg, color: '#be185d' }}>
              <Calendar size={13} /> {formatDate(post.date)}
            </span>
          </div>

          {post.coverImage && (
            <img
              src={post.coverImage}
              alt={post.title}
              className="mt-8 h-auto w-full rounded-2xl border border-sky-100 object-cover shadow-card"
              onError={(e) => e.currentTarget.remove()}
            />
          )}

          <div className="prose mt-8 max-w-none space-y-4 rounded-3xl bg-white/85 p-5 text-sm leading-relaxed text-slate-700 shadow-card ring-1 ring-sky-100 [overflow-wrap:anywhere] sm:p-8 sm:text-base">
            {post.content.split('\n').filter(Boolean).map((para, i) => (
              <p key={i}>{para}</p>
            ))}
          </div>
        </article>
      </main>
      <Footer />
      <FloatingAssistant />
    </div>
  )
}
