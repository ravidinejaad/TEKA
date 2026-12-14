import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Header17 from '../../components/ui/Header17';
import Footer from '../../components/layout/Footer';
import Button from '../../components/ui/Button';
import { useAuth } from '../../context/AuthContext';
import {
  Sparkles,
  ArrowRight,
  Zap,
  Target,
  BarChart3,
  Trophy,
  CheckCircle,
  HelpCircle,
  Users,
} from 'lucide-react';
import './LandingPage.css';

const SECTIONS = [
  { id: 'hero', label: 'Hero' },
  { id: 'stats', label: 'Statistics' },
  { id: 'about', label: 'About' },
  { id: 'features', label: 'Features' },
  { id: 'cta', label: 'CTA' },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [scrollY, setScrollY] = useState(0);
  const [activeSection, setActiveSection] = useState('hero');
  const [animatedElements, setAnimatedElements] = useState(new Set());

  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const currentScrollY = window.scrollY;
          setScrollY(currentScrollY);

          // Update active section based on scroll position
          const headerOffset = 150;
          for (const section of SECTIONS) {
            const element = document.getElementById(section.id);
            if (element) {
              const { top, bottom } = element.getBoundingClientRect();
              if (top < headerOffset && bottom > headerOffset) {
                setActiveSection(section.id);
                break;
              }
            }
          }

          // Trigger animations for visible elements
          triggerScrollAnimations();
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Trigger scroll animations when elements come into view
  const triggerScrollAnimations = () => {
    const elements = document.querySelectorAll(
      '[data-scroll-animate]'
    );

    elements.forEach((element) => {
      if (animatedElements.has(element)) return;

      const rect = element.getBoundingClientRect();
      const isVisible = rect.top < window.innerHeight * 0.8 && rect.bottom > 0;

      if (isVisible) {
        const animationType = element.dataset.scrollAnimate;
        element.classList.add(`animate-${animationType}`);
        setAnimatedElements((prev) => new Set([...prev, element]));
      }
    });
  };

  // Smooth scroll to section
  const scrollToSection = (sectionId) => {
    const element = document.getElementById(sectionId);
    if (element) {
      const headerOffset = 80;
      const elementPosition = element.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth'
      });
    }
  };

  // Parallax offsets (disabled on mobile via CSS)
  const heroOffset = scrollY * 0.4;
  const midOffset = scrollY * 0.25;

  return (
    <div className="landing-page min-h-screen flex flex-col bg-slate-50">
      <Header17 />

      {/* Scroll Position Indicator */}
      <div className="scroll-indicator">
        {SECTIONS.map((section) => (
          <button
            key={section.id}
            onClick={() => scrollToSection(section.id)}
            className={`indicator-dot ${activeSection === section.id ? 'active' : ''}`}
            title={section.label}
            aria-label={`Scroll to ${section.label}`}
          />
        ))}
      </div>

      {/* Hero Section with Parallax */}
      <section id="hero" className="hero-section relative overflow-hidden min-h-[85vh] sm:min-h-[90vh] flex items-center justify-center bg-gradient-to-br from-purple-900 via-purple-700 to-indigo-800 text-white px-4 sm:px-6 py-16 sm:py-20 mt-16">{/* Added mt-16 for fixed header spacing */}
        {/* Parallax Background Glowing Blobs */}
        <div
          className="absolute -top-32 -left-32 w-96 h-96 bg-purple-400 rounded-full mix-blend-screen filter blur-3xl opacity-30 pointer-events-none"
          style={{ transform: `translateY(${heroOffset * 0.3}px)` }}
        />
        <div
          className="absolute -bottom-32 -right-32 w-[30rem] h-[30rem] bg-indigo-400 rounded-full mix-blend-screen filter blur-3xl opacity-25 pointer-events-none"
          style={{ transform: `translateY(${heroOffset * 0.5}px)` }}
        />
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[40rem] h-[40rem] bg-purple-500/20 rounded-full filter blur-[120px] pointer-events-none"
          style={{ transform: `translateY(${heroOffset * 0.2}px)` }}
        />

        {/* Hero Content */}
        <div className="relative z-10 max-w-4xl mx-auto text-center space-y-6 sm:space-y-8 animate-fade-in px-4">
          {/* Pill Badge */}
          <div className="inline-flex items-center gap-2 px-3 sm:px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-purple-200 text-xs sm:text-sm font-medium shadow-sm animate-fade-in-down animate-delay-100" data-scroll-animate="fade-in-down">
            <Sparkles className="w-3 h-3 sm:w-4 sm:h-4 text-purple-300" />
            <span className="hidden sm:inline">Platform Kuis Pembelajaran Interaktif Modern</span>
            <span className="sm:hidden">Platform Kuis Modern</span>
          </div>

          <h1 className="text-3xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold tracking-tight text-white leading-tight px-2 animate-fade-in-up animate-delay-200" data-scroll-animate="fade-in-up">
            Platform Pembelajaran{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-200 via-pink-200 to-indigo-200">
              Generasi Baru
            </span>
          </h1>

          <p className="text-sm sm:text-lg md:text-xl text-purple-100/90 max-w-2xl mx-auto leading-relaxed px-4 animate-fade-in-up animate-delay-300" data-scroll-animate="fade-in-up">
            Tingkatkan efektivitas pembelajaran dengan sistem kuis interaktif, analitik real-time, dan pengalaman pengguna yang dirancang khusus untuk pendidikan modern.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 sm:gap-4 pt-2 sm:pt-4 px-4 animate-fade-in-up animate-delay-400" data-scroll-animate="fade-in-up">
            <Button
              size="lg"
              variant="white"
              className="w-full sm:w-auto shadow-xl hover:scale-105 active:scale-95 text-sm sm:text-base md:text-lg font-bold"
              onClick={() => navigate(isAuthenticated ? '/dashboard' : '/register')}
              icon={ArrowRight}
              iconPosition="right"
            >
              {isAuthenticated ? 'Buka Dashboard' : 'Mulai Belajar Sekarang'}
            </Button>
            <Button
              size="lg"
              variant="white-outline"
              className="w-full sm:w-auto hover:scale-105 active:scale-95 text-sm sm:text-base md:text-lg font-bold"
              onClick={() => navigate('/quizzes')}
            >
              Jelajahi Kuis
            </Button>
          </div>

          {/* Quick Features List */}
          <div className="pt-6 sm:pt-8 flex flex-wrap items-center justify-center gap-3 sm:gap-6 text-xs sm:text-sm text-purple-200/80 px-4 animate-fade-in-up animate-delay-400" data-scroll-animate="fade-in-up">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <CheckCircle className="w-3 h-3 sm:w-4 sm:h-4 text-emerald-400 flex-shrink-0" />
              <span>Koreksi Otomatis</span>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2">
              <CheckCircle className="w-3 h-3 sm:w-4 sm:h-4 text-emerald-400 flex-shrink-0" />
              <span>Pembahasan Lengkap</span>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2">
              <CheckCircle className="w-3 h-3 sm:w-4 sm:h-4 text-emerald-400 flex-shrink-0" />
              <span className="hidden sm:inline">Akses Gratis Selamanya</span>
              <span className="sm:hidden">Gratis Selamanya</span>
            </div>
          </div>
        </div>
      </section>

      {/* Statistics Section with Parallax */}
      <section id="stats" className="py-12 sm:py-16 bg-white border-b border-slate-200/80 relative">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 md:gap-8 text-center">
            {[
              { number: '10K+', label: 'Pengguna Aktif', icon: Users },
              { number: '1000+', label: 'Kuis Terverifikasi', icon: HelpCircle },
              { number: '50K+', label: 'Pertanyaan Terjawab', icon: Zap },
              { number: '98%', label: 'Tingkat Kepuasan', icon: Trophy },
            ].map((stat, i) => {
              const Icon = stat.icon;
              return (
                <div
                  key={i}
                  className="stat-card p-3 sm:p-4 rounded-2xl hover:bg-purple-50/50 transition-all duration-300 group"
                  data-scroll-animate="scale-in"
                  style={{ transform: `translateY(${midOffset * 0.15}px)` }}
                >
                  <div className="w-8 h-8 sm:w-10 sm:h-10 mx-auto mb-2 sm:mb-3 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <p className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 mb-1 tracking-tight">
                    {stat.number}
                  </p>
                  <p className="text-xs sm:text-sm font-medium text-slate-500">{stat.label}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Why Choose TEKA (Features) */}
      <section id="about" className="py-16 sm:py-20 md:py-24 bg-gradient-to-b from-white to-purple-50/50 relative">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-purple-600 bg-purple-100 px-3 py-1 rounded-full animate-fade-in-down animate-delay-100" data-scroll-animate="fade-in-down">
              Tentang TEKA
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight animate-fade-in-up animate-delay-200" data-scroll-animate="fade-in-up">
              Platform Kuis Terlengkap
            </h2>
            <p className="text-slate-600 text-sm sm:text-base px-4 animate-fade-in-up animate-delay-300" data-scroll-animate="fade-in-up">
              TEKA adalah platform pembelajaran digital yang dirancang khusus untuk memudahkan siswa dan guru dalam proses belajar mengajar melalui sistem kuis interaktif.
            </p>
          </div>

          {/* About Content Grid */}
          <div className="grid md:grid-cols-2 gap-8 sm:gap-10 lg:gap-12 items-center">
            {/* Left Column - Text Content */}
            <div className="space-y-6 animate-fade-in-left animate-delay-200" data-scroll-animate="fade-in-left">
              <div className="space-y-4">
                <h3 className="text-xl sm:text-2xl font-bold text-slate-900">
                  Mengapa TEKA Berbeda?
                </h3>
                <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
                  TEKA dilengkapi dengan fitur-fitur inovatif yang tidak akan Anda temukan di platform pembelajaran lain. Kami fokus pada pengalaman pengguna yang seamless dan hasil belajar yang optimal.
                </p>
              </div>

              <div className="space-y-3">
                {[
                  {
                    icon: CheckCircle,
                    title: 'Kuis Berkualitas Tinggi',
                    desc: 'Semua soal telah diverifikasi oleh pakar pendidikan dan disesuaikan dengan kurikulum terkini.'
                  },
                  {
                    icon: Zap,
                    title: 'Teknologi Real-Time',
                    desc: 'Nikmati pengalaman belajar yang responsif dengan feedback instan dan data yang diperbarui setiap saat.'
                  },
                  {
                    icon: Trophy,
                    title: 'Kompetisi Sehat',
                    desc: 'Bersaing dengan siswa lain dalam papan peringkat kelas dan dapatkan motivasi tambahan untuk belajar.'
                  },
                  {
                    icon: BarChart3,
                    title: 'Analitik Mendalam',
                    desc: 'Pantau progress dengan dashboard komprehensif yang menampilkan perkembangan nilai secara detail.'
                  }
                ].map((item, i) => {
                  const Icon = item.icon;
                  return (
                    <div key={i} className="flex gap-3 sm:gap-4 animate-fade-in-up" data-scroll-animate="fade-in-up" style={{ animationDelay: `${(i + 1) * 100}ms` }}>
                      <div className="flex-shrink-0">
                        <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-purple-100 text-purple-600">
                          <Icon className="w-5 h-5" />
                        </div>
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900 text-sm sm:text-base">{item.title}</p>
                        <p className="text-slate-600 text-xs sm:text-sm">{item.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right Column - Visual Stats */}
            <div className="space-y-6 animate-fade-in-right animate-delay-300" data-scroll-animate="fade-in-right">
              <div className="bg-gradient-to-br from-purple-50 to-indigo-50 rounded-3xl p-6 sm:p-8 border border-purple-100">
                <div className="space-y-6">
                  {[
                    { number: '500+', label: 'Paket Soal', desc: 'Dari berbagai mata pelajaran dan tingkat kesulitan' },
                    { number: '100K+', label: 'Siswa Terdaftar', desc: 'Tersebar di seluruh Indonesia yang aktif belajar' },
                    { number: '24/7', label: 'Akses Tanpa Batas', desc: 'Belajar kapan saja, dimana saja sesuai keinginan Anda' }
                  ].map((stat, i) => (
                    <div key={i} className="pb-6 border-b border-purple-200 last:pb-0 last:border-0 animate-scale-in" data-scroll-animate="scale-in" style={{ animationDelay: `${(i + 1) * 150}ms` }}>
                      <p className="text-3xl sm:text-4xl font-extrabold text-purple-600 mb-2">{stat.number}</p>
                      <p className="font-semibold text-slate-900 text-sm sm:text-base mb-1">{stat.label}</p>
                      <p className="text-slate-600 text-xs sm:text-sm">{stat.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* CTA Button */}
              <div className="pt-2 animate-fade-in-up animate-delay-400" data-scroll-animate="fade-in-up">
                <Button
                  size="lg"
                  variant="primary"
                  className="w-full font-semibold py-3 sm:py-4"
                  onClick={() => navigate(isAuthenticated ? '/dashboard' : '/register')}
                >
                  {isAuthenticated ? 'Lanjut Belajar' : 'Mulai Sekarang'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-16 sm:py-20 md:py-24 bg-white relative">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-purple-600 bg-purple-100 px-3 py-1 rounded-full animate-fade-in-down animate-delay-100" data-scroll-animate="fade-in-down">
              Keunggulan Kami
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight animate-fade-in-up animate-delay-200" data-scroll-animate="fade-in-up">
              Mengapa Memilih TEKA?
            </h2>
            <p className="text-slate-600 text-sm sm:text-base px-4 animate-fade-in-up animate-delay-300" data-scroll-animate="fade-in-up">
              Dirancang dengan antarmuka yang bersih, intuitif, dan responsif untuk memaksimalkan fokus belajar.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {[
              {
                icon: Target,
                title: 'Fokus & Terarah',
                desc: 'Kuis terstruktur rapi berdasarkan kategori dan kurikulum kelas yang jelas.',
                badge: 'Terorganisir',
              },
              {
                icon: Zap,
                title: 'Cepat & Interaktif',
                desc: 'Simulasi ujian realtime dengan pewaktu presisi dan auto-save jawaban instan.',
                badge: 'Real-time',
              },
              {
                icon: BarChart3,
                title: 'Analitik Detail',
                desc: 'Skor instan beserta pembahasan mendalam setiap butir soal selesai dikerjakan.',
                badge: 'Evaluasi',
              },
              {
                icon: Trophy,
                title: 'Peringkat & Riwayat',
                desc: 'Lihat peringkat kelas, pantau riwayat perkembangan nilai dan skor Anda.',
                badge: 'Kompetisi',
              },
            ].map((feature, i) => {
              const Icon = feature.icon;
              return (
                <div
                  key={i}
                  className="feature-card p-5 sm:p-6 bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-lg hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between"
                  data-scroll-animate="fade-in-up"
                >
                  <div>
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-4 sm:mb-5 border border-purple-100">
                      <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
                    </div>
                    <span className="text-[10px] sm:text-[11px] font-bold text-purple-600 uppercase tracking-wider">
                      {feature.badge}
                    </span>
                    <h3 className="text-base sm:text-lg font-bold text-slate-900 mt-1 mb-2">
                      {feature.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">{feature.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section id="cta" className="py-16 sm:py-20 bg-gradient-to-r from-purple-700 to-indigo-700 text-white relative overflow-hidden">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-5 sm:space-y-6 relative z-10">
          <h2 className="text-2xl sm:text-4xl md:text-5xl font-extrabold tracking-tight px-4 animate-fade-in-up animate-delay-100" data-scroll-animate="fade-in-up">
            Siap Menguji Pengetahuan Anda?
          </h2>
          <p className="text-sm sm:text-base md:text-lg text-purple-100 max-w-xl mx-auto px-4 animate-fade-in-up animate-delay-200" data-scroll-animate="fade-in-up">
            Bergabunglah sekarang secara gratis dan mulai jelajahi ratusan kuis menarik dari berbagai mata pelajaran.
          </p>
          <div className="pt-2 px-4 animate-fade-in-up animate-delay-300" data-scroll-animate="fade-in-up">
            <Button
              size="lg"
              variant="white"
              className="shadow-2xl px-8 sm:px-10 py-4 sm:py-5 text-base sm:text-lg md:text-xl font-bold w-full sm:w-auto"
              onClick={() => navigate(isAuthenticated ? '/dashboard' : '/register')}
            >
              {isAuthenticated ? 'Ke Dashboard Saya' : 'Daftar Sekarang - Gratis!'}
            </Button>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}

