import { Link } from 'react-router-dom';
import {
  Shield, Lock, Eye, EyeOff, Key, Server, Zap,
  Upload, Download, Share2, CheckCircle, ArrowRight,
  Globe, Database, Cpu, FileText, Users
} from 'lucide-react';

const STEPS = [
  {
    num: '01',
    icon: Key,
    title: 'Faylni tanlaysiz',
    desc: 'Brauzeringizda fayl tanlanadi. U hech qaerga yuborilmaydi — hamma narsa qurilmangizda sodir bo\'ladi.',
  },
  {
    num: '02',
    icon: Cpu,
    title: 'Brauzer shifrlaydi',
    desc: 'AES-256-GCM algoritmi yordamida fayl to\'liq shifrlangach, faqat shifrlangan ma\'lumot serverga jo\'natiladi.',
  },
  {
    num: '03',
    icon: Server,
    title: 'Server faqat qulf saqlaydi',
    desc: 'Server shifrlangan faylni saqlaydi. Kalit esa faqat sizda — server hech qachon ochiq faylni ko\'rmaydi.',
  },
  {
    num: '04',
    icon: Download,
    title: 'Faqat siz ochasiz',
    desc: 'Yuklab olayotganda fayl brauzeringizda shifr ochiladi. Kalit serverga hech qachon kelmaydi.',
  },
];

const FEATURES = [
  {
    icon: Lock,
    color: '99,102,241',
    title: 'AES-256-GCM shifrlash',
    desc: 'Harbiy darajadagi shifrlash standarti. Dunyo bo\'ylab moliyaviy va davlat muassasalari ishlatadigan algoritm.',
  },
  {
    icon: EyeOff,
    color: '16,185,129',
    title: 'Zero-knowledge arxitektura',
    desc: 'Serverimiz fayllaringizni hech qachon ko\'rmaydi. Kalit faqat sizning qurilmangizda saqlanadi.',
  },
  {
    icon: Cpu,
    color: '139,92,246',
    title: 'Brauzerda shifrlash',
    desc: 'Shifrlash va shifr ochish faqat sizning brauzeringizda sodir bo\'ladi. Internet orqali ochiq ma\'lumot o\'tmaydi.',
  },
  {
    icon: Globe,
    color: '245,158,11',
    title: 'Xavfsiz ulashish',
    desc: 'Faylni ulashganda ham shifrlangan holda uzatiladi. Havola muddati tugashi va parol o\'rnatish mumkin.',
  },
  {
    icon: Database,
    color: '239,68,68',
    title: 'Ma\'lumotlar himoyalangan',
    desc: 'Hatto bizning serverlarimiz buzilsa ham, shifrlangan fayllar kalit bo\'lmasa ochib bo\'lmaydi.',
  },
  {
    icon: Key,
    color: '99,102,241',
    title: 'Unikal kalit',
    desc: 'Har bir fayl uchun alohida shifrlash kaliti yaratiladi. Bir fayl buzilsa, qolganlari xavfsiz qoladi.',
  },
];

const COMPARISON = [
  { feature: 'Fayllar shifrlangan', us: true, others: false },
  { feature: 'Server fayllarni ko\'ra olmaydi', us: true, others: false },
  { feature: 'Kalit faqat foydalanuvchida', us: true, others: false },
  { feature: 'Brauzerda shifrlash', us: true, others: false },
  { feature: 'Xavfsiz ulashish', us: true, others: true },
  { feature: 'Bepul saqlash (10 GB)', us: true, others: true },
];

function FeatureCard({ icon: Icon, color, title, desc }) {
  return (
    <div
      className="rounded-2xl p-6 group hover:scale-[1.02] transition-all duration-300"
      style={{
        background: 'rgba(14,14,26,0.8)',
        border: '1px solid rgba(255,255,255,0.06)',
      }}
    >
      <div
        className="w-11 h-11 rounded-xl flex items-center justify-center mb-4"
        style={{ background: `rgba(${color},0.15)` }}
      >
        <Icon className="w-5 h-5" style={{ color: `rgb(${color})` }} />
      </div>
      <h3 className="text-base font-semibold text-text-primary mb-2">{title}</h3>
      <p className="text-sm text-text-secondary leading-relaxed">{desc}</p>
    </div>
  );
}

export function Landing() {
  return (
    <div className="min-h-screen bg-bg-base overflow-x-hidden">

      {/* ── Nav ───────────────────────────────────────────────────────────── */}
      <nav
        className="sticky top-0 z-40 flex items-center justify-between px-6 lg:px-12 h-16"
        style={{
          backdropFilter: 'blur(20px)',
          background: 'rgba(4,4,10,0.85)',
          borderBottom: '1px solid rgba(255,255,255,0.05)',
        }}
      >
        <div className="flex items-center gap-3">
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
          >
            <Shield className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-base gradient-text">Fayllar</span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/login"
            className="text-sm text-text-secondary hover:text-text-primary transition-colors px-4 py-2"
          >
            Kirish
          </Link>
          <Link
            to="/register"
            className="text-sm font-medium text-white px-4 py-2 rounded-xl transition-all duration-200 hover:opacity-90"
            style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
          >
            Bepul boshlash
          </Link>
        </div>
      </nav>

      {/* ── Hero ──────────────────────────────────────────────────────────── */}
      <section className="relative flex flex-col items-center text-center px-6 pt-24 pb-20 overflow-hidden">
        {/* Orbs */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[400px] rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(ellipse, rgba(99,102,241,0.15) 0%, transparent 70%)', filter: 'blur(60px)' }} />
        <div className="absolute bottom-0 left-1/4 w-[400px] h-[300px] rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(ellipse, rgba(139,92,246,0.1) 0%, transparent 70%)', filter: 'blur(50px)' }} />

        {/* Badge */}
        <div
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full mb-8 text-xs font-medium"
          style={{ background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.25)', color: '#818cf8' }}
        >
          <div className="w-1.5 h-1.5 rounded-full bg-emerald animate-pulse" />
          Zero-knowledge · AES-256-GCM · Brauzerda shifrlash
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-text-primary leading-[1.1] max-w-3xl mb-6">
          Fayllaringiz — faqat{' '}
          <span className="gradient-text">sizning</span>
        </h1>
        <p className="text-lg text-text-secondary max-w-xl mb-10 leading-relaxed">
          Harbiy darajadagi shifrlash, to'liq brauzeringizda. Hatto biz ham fayllaringizni ko'ra olmaymiz — bu texnologiya, va'da emas.
        </p>

        <div className="flex flex-col sm:flex-row items-center gap-3">
          <Link
            to="/register"
            className="flex items-center gap-2 px-6 py-3 rounded-xl text-white font-medium transition-all duration-200 hover:opacity-90 hover:scale-[1.02]"
            style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', boxShadow: '0 0 32px rgba(99,102,241,0.3)' }}
          >
            Bepul boshlash
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/login"
            className="flex items-center gap-2 px-6 py-3 rounded-xl text-text-secondary hover:text-text-primary transition-colors"
            style={{ border: '1px solid rgba(255,255,255,0.08)' }}
          >
            Akkauntga kirish
          </Link>
        </div>

        {/* Stats */}
        <div className="flex flex-wrap items-center justify-center gap-8 mt-16">
          {[
            { val: '10 GB', label: 'Bepul xotira' },
            { val: 'AES-256', label: 'Shifrlash standarti' },
            { val: '0', label: 'Server ko\'rgan fayl' },
          ].map(({ val, label }) => (
            <div key={label} className="text-center">
              <p className="text-2xl font-bold gradient-text">{val}</p>
              <p className="text-xs text-text-muted mt-1">{label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── How it works ──────────────────────────────────────────────────── */}
      <section className="px-6 lg:px-12 py-20 max-w-5xl mx-auto">
        <div className="text-center mb-14">
          <p className="text-xs font-semibold text-accent-light uppercase tracking-widest mb-3">Qanday ishlaydi</p>
          <h2 className="text-3xl lg:text-4xl font-bold text-text-primary">
            To'rtta qadam, mutlaq xavfsizlik
          </h2>
        </div>

        <div className="grid md:grid-cols-2 gap-5">
          {STEPS.map(({ num, icon: Icon, title, desc }) => (
            <div
              key={num}
              className="flex gap-5 p-6 rounded-2xl"
              style={{ background: 'rgba(14,14,26,0.8)', border: '1px solid rgba(255,255,255,0.06)' }}
            >
              <div className="shrink-0">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center"
                  style={{ background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.2)' }}
                >
                  <Icon className="w-5 h-5 text-accent-light" />
                </div>
              </div>
              <div>
                <span className="text-xs font-mono text-text-muted">{num}</span>
                <h3 className="text-base font-semibold text-text-primary mt-0.5 mb-2">{title}</h3>
                <p className="text-sm text-text-secondary leading-relaxed">{desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Visual diagram */}
        <div
          className="mt-10 p-6 rounded-2xl"
          style={{ background: 'rgba(99,102,241,0.04)', border: '1px solid rgba(99,102,241,0.12)' }}
        >
          <div className="flex flex-wrap items-center justify-center gap-3 text-sm">
            {[
              { label: 'Sizning fayl', icon: FileText, color: 'text-text-primary' },
              { arrow: true },
              { label: 'Brauzer shifrlaydi', icon: Cpu, color: 'text-amber' },
              { arrow: true },
              { label: 'Shifrlangan fayl', icon: Lock, color: 'text-accent-light' },
              { arrow: true },
              { label: 'Server saqlaydi', icon: Server, color: 'text-text-muted' },
            ].map((item, i) =>
              item.arrow ? (
                <ArrowRight key={i} className="w-4 h-4 text-border-strong" />
              ) : (
                <div key={i} className={`flex items-center gap-2 px-3 py-2 rounded-xl ${item.color}`}
                  style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}>
                  <item.icon className="w-4 h-4" />
                  <span className="text-xs font-medium">{item.label}</span>
                </div>
              )
            )}
          </div>
          <p className="text-center text-xs text-text-muted mt-4">
            Server faqat shifrlangan faylni ko'radi — ochiq ma'lumot hech qachon serverga yetib bormaydi
          </p>
        </div>
      </section>

      {/* ── Features ──────────────────────────────────────────────────────── */}
      <section className="px-6 lg:px-12 py-20" style={{ background: 'rgba(8,8,15,0.6)' }}>
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <p className="text-xs font-semibold text-accent-light uppercase tracking-widest mb-3">Xavfsizlik</p>
            <h2 className="text-3xl lg:text-4xl font-bold text-text-primary">
              Nima uchun xavfsiz?
            </h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((f) => <FeatureCard key={f.title} {...f} />)}
          </div>
        </div>
      </section>

      {/* ── Comparison ────────────────────────────────────────────────────── */}
      <section className="px-6 lg:px-12 py-20 max-w-3xl mx-auto">
        <div className="text-center mb-14">
          <p className="text-xs font-semibold text-accent-light uppercase tracking-widest mb-3">Taqqoslash</p>
          <h2 className="text-3xl lg:text-4xl font-bold text-text-primary">
            Oddiy bulut xotira vs Fayllar
          </h2>
        </div>
        <div
          className="rounded-2xl overflow-hidden"
          style={{ border: '1px solid rgba(255,255,255,0.06)' }}
        >
          <div
            className="grid grid-cols-3 px-6 py-4"
            style={{ background: 'rgba(14,14,26,0.9)', borderBottom: '1px solid rgba(255,255,255,0.06)' }}
          >
            <span className="text-sm font-semibold text-text-muted">Imkoniyat</span>
            <span className="text-sm font-bold text-accent-light text-center">Fayllar</span>
            <span className="text-sm font-semibold text-text-muted text-center">Google Drive va boshqalar</span>
          </div>
          {COMPARISON.map(({ feature, us, others }, i) => (
            <div
              key={feature}
              className="grid grid-cols-3 px-6 py-4"
              style={{
                borderBottom: i < COMPARISON.length - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none',
                background: i % 2 === 0 ? 'rgba(8,8,15,0.6)' : 'rgba(14,14,26,0.4)',
              }}
            >
              <span className="text-sm text-text-secondary">{feature}</span>
              <div className="flex justify-center">
                {us
                  ? <CheckCircle className="w-5 h-5 text-emerald" />
                  : <span className="w-5 h-5 flex items-center justify-center text-rose text-lg">✗</span>
                }
              </div>
              <div className="flex justify-center">
                {others
                  ? <CheckCircle className="w-5 h-5 text-emerald" />
                  : <span className="w-5 h-5 flex items-center justify-center text-rose text-lg leading-none">✗</span>
                }
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── CTA ───────────────────────────────────────────────────────────── */}
      <section className="px-6 lg:px-12 py-20">
        <div
          className="max-w-3xl mx-auto rounded-3xl p-10 text-center relative overflow-hidden"
          style={{ background: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.2)' }}
        >
          <div className="absolute inset-0 pointer-events-none"
            style={{ background: 'radial-gradient(ellipse at center, rgba(99,102,241,0.1) 0%, transparent 70%)' }} />
          <div className="relative z-10">
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-6"
              style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', boxShadow: '0 0 32px rgba(99,102,241,0.4)' }}
            >
              <Shield className="w-7 h-7 text-white" />
            </div>
            <h2 className="text-3xl font-bold text-text-primary mb-4">
              Bugun boshlang — bepul
            </h2>
            <p className="text-text-secondary mb-8 max-w-md mx-auto leading-relaxed">
              10 GB bepul xotira, hech qanday kredit karta talab etilmaydi. Fayllaringiz faqat sizniki.
            </p>
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl text-white font-semibold transition-all duration-200 hover:opacity-90 hover:scale-[1.02]"
              style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', boxShadow: '0 0 32px rgba(99,102,241,0.3)' }}
            >
              Bepul akkount yaratish
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer ────────────────────────────────────────────────────────── */}
      <footer
        className="px-6 lg:px-12 py-8 flex flex-col sm:flex-row items-center justify-between gap-4"
        style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}
      >
        <div className="flex items-center gap-3">
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
          >
            <Shield className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="text-sm font-bold gradient-text">Fayllar</span>
        </div>
        <p className="text-xs text-text-muted">
          E2E shifrlangan · Zero-knowledge · AES-256-GCM
        </p>
        <div className="flex items-center gap-4">
          <Link to="/login" className="text-xs text-text-muted hover:text-text-secondary transition-colors">Kirish</Link>
          <Link to="/register" className="text-xs text-text-muted hover:text-text-secondary transition-colors">Ro'yxatdan o'tish</Link>
        </div>
      </footer>
    </div>
  );
}

export default Landing;
