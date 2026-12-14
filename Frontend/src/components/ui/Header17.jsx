import React, { useState, useEffect } from 'react';
import { ArrowRight, X, ChevronRight, Home, Info, Sparkles, LayoutDashboard } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Button from './Button';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from './Sheet';

const navLinks = [
  { label: 'Beranda', href: '#hero', isAnchor: true, icon: Home },
  { label: 'Tentang', href: '#about', isAnchor: true, icon: Info },
  { label: 'Keunggulan', href: '#features', isAnchor: true, icon: Sparkles },
];

export default function Header17() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState('hero');
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();

  const getDashboardPath = () => {
    if (user?.role === 'admin') return '/admin/dashboard';
    if (user?.role === 'teacher') return '/teacher/dashboard';
    return '/dashboard';
  };

  // Detect active section & scroll elevation
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 12);

      const sections = ['hero', 'about', 'features'];
      const scrollPosition = window.scrollY + 150;

      for (const section of sections) {
        const element = document.getElementById(section);
        if (element) {
          const { offsetTop, offsetHeight } = element;
          if (scrollPosition >= offsetTop && scrollPosition < offsetTop + offsetHeight) {
            setActiveSection(section);
            return;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Auto-close mobile sheet if viewport expands to desktop (md >= 768px)
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768 && open) {
        setOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [open]);

  const handleNavClick = (e, link) => {
    if (link.isAnchor) {
      e.preventDefault();
      const sectionId = link.href.substring(1);
      setOpen(false);
      setTimeout(() => {
        const element = document.getElementById(sectionId);
        if (element) {
          const headerOffset = 80;
          const elementPosition = element.getBoundingClientRect().top;
          const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

          window.scrollTo({
            top: offsetPosition,
            behavior: 'smooth',
          });
        }
      }, 120);
    } else {
      e.preventDefault();
      setOpen(false);
      navigate(link.href);
    }
  };

  return (
    <section
      className={`fixed top-0 left-0 right-0 z-[100] border-b transition-all duration-300 ${
        scrolled
          ? 'bg-white/95 backdrop-blur-md border-slate-200/90 shadow-md shadow-slate-900/5'
          : 'bg-white/90 backdrop-blur-md border-slate-200/70'
      }`}
    >
      <header className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-8 lg:px-10">
        {/* Logo */}
        <a
          href="/"
          className="flex items-center gap-2.5 group"
          onClick={(e) => {
            e.preventDefault();
            navigate('/');
          }}
        >
          <img 
            src="/logo.png" 
            alt="TEKA Logo" 
            className="w-9 h-9 object-contain group-hover:scale-105 transition-transform"
          />
          <span className="font-bold text-xl text-slate-900 tracking-tight flex items-center gap-1">
            TEKA
            <span className="text-purple-600 text-xs font-black px-1.5 py-0.5 rounded-md bg-purple-50 uppercase tracking-widest border border-purple-100">
              Quiz
            </span>
          </span>
        </a>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-1 md:flex">
          {navLinks.map((link) => (
            <a
              key={link.label}
              href={link.href}
              onClick={(e) => handleNavClick(e, link)}
              className={`nav-link rounded-lg px-3.5 py-1.5 text-sm transition-colors cursor-pointer ${
                activeSection === link.href.substring(1)
                  ? 'active text-purple-600 font-semibold'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Desktop actions */}
        <div className="hidden items-center gap-2.5 md:flex">
          {isAuthenticated ? (
            <Button
              size="sm"
              variant="primary"
              icon={LayoutDashboard}
              onClick={() => navigate(getDashboardPath())}
            >
              Dashboard
            </Button>
          ) : (
            <>
              <Button size="sm" variant="white" onClick={() => navigate('/login')}>
                Masuk
              </Button>
              <Button size="sm" variant="primary" onClick={() => navigate('/register')}>
                Daftar <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </>
          )}
        </div>

        {/* Mobile Hamburger + Slide-in Sheet */}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <button
              type="button"
              aria-label={open ? 'Tutup menu' : 'Buka menu'}
              aria-expanded={open}
              onClick={() => setOpen((prev) => !prev)}
              className={`relative flex h-10 w-10 flex-col items-center justify-center rounded-xl border transition-all duration-200 md:hidden cursor-pointer ${
                open
                  ? 'border-purple-300 bg-purple-50 shadow-sm'
                  : 'border-slate-200 bg-white hover:border-purple-300 hover:bg-slate-50 shadow-sm'
              }`}
            >
              <span className="sr-only">{open ? 'Tutup menu' : 'Buka menu'}</span>
              <span
                className={`block h-0.5 w-5 rounded-full transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  open
                    ? 'translate-y-[6px] rotate-45 bg-purple-700'
                    : 'bg-slate-800'
                }`}
              />
              <span
                className={`my-[4px] block h-0.5 w-5 rounded-full transition-all duration-200 ease-out ${
                  open
                    ? 'scale-x-0 opacity-0 bg-purple-700'
                    : 'scale-x-100 opacity-100 bg-slate-800'
                }`}
              />
              <span
                className={`block h-0.5 w-5 rounded-full transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  open
                    ? '-translate-y-[6px] -rotate-45 bg-purple-700'
                    : 'bg-slate-800'
                }`}
              />
            </button>
          </SheetTrigger>

          <SheetContent side="right" className="flex w-[290px] sm:w-80 flex-col p-0" open={open}>
            {/* Drawer Header */}
            <SheetHeader className="px-5 py-3.5 border-b border-slate-100 flex-row items-center justify-between gap-3">
              <SheetTitle asChild>
                <a
                  href="/"
                  className="flex items-center gap-2.5 font-bold tracking-tight text-slate-900 min-w-0"
                  onClick={(e) => {
                    e.preventDefault();
                    setOpen(false);
                    navigate('/');
                  }}
                >
                  <img 
                    src="/logo.png" 
                    alt="TEKA Logo" 
                    className="w-9 h-9 object-contain shrink-0"
                  />
                  <div className="leading-tight min-w-0">
                    <span className="block text-base font-extrabold text-slate-900 truncate">TEKA</span>
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-purple-600">
                      Menu Navigasi
                    </span>
                  </div>
                </a>
              </SheetTitle>

              <button
                type="button"
                aria-label="Tutup menu"
                onClick={() => setOpen(false)}
                className="w-10 h-10 flex items-center justify-center shrink-0 rounded-xl bg-slate-100 hover:bg-purple-50 text-slate-600 hover:text-purple-700 border border-slate-200 hover:border-purple-200 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </SheetHeader>

            {/* Drawer Nav Links with Staggered Smooth Transition */}
            <nav className="flex-1 overflow-y-auto px-4 py-5 space-y-2">
              <div className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Navigasi Halaman
              </div>
              {navLinks.map((link, index) => {
                const Icon = link.icon;
                const isActive = activeSection === link.href.substring(1);
                return (
                  <a
                    key={link.label}
                    href={link.href}
                    onClick={(e) => handleNavClick(e, link)}
                    style={{
                      transitionDelay: open ? `${60 + index * 55}ms` : '0ms',
                    }}
                    className={`group flex items-center justify-between rounded-xl px-3.5 py-3 text-sm font-semibold transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer border ${
                      open ? 'translate-x-0 opacity-100' : 'translate-x-6 opacity-0'
                    } ${
                      isActive
                        ? 'bg-purple-600 text-white border-purple-600 shadow-md shadow-purple-200'
                        : 'bg-slate-50/80 text-slate-700 border-slate-200/80 hover:bg-purple-50 hover:text-purple-700 hover:border-purple-200'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon
                        className={`w-4 h-4 transition-colors ${
                          isActive ? 'text-white' : 'text-slate-500 group-hover:text-purple-600'
                        }`}
                      />
                      <span>{link.label}</span>
                    </span>
                    <ChevronRight
                      className={`w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 ${
                        isActive ? 'text-white/90' : 'text-slate-400 group-hover:text-purple-600'
                      }`}
                    />
                  </a>
                );
              })}
            </nav>

            {/* Drawer Footer Actions */}
            <div
              style={{ transitionDelay: open ? '230ms' : '0ms' }}
              className={`p-5 border-t border-slate-100 bg-slate-50/70 space-y-2.5 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                open ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
              }`}
            >
              {isAuthenticated ? (
                <Button
                  variant="primary"
                  size="md"
                  className="w-full"
                  icon={LayoutDashboard}
                  onClick={() => {
                    setOpen(false);
                    navigate(getDashboardPath());
                  }}
                >
                  Buka Dashboard
                </Button>
              ) : (
                <>
                  <Button
                    variant="outline"
                    size="md"
                    className="w-full"
                    onClick={() => {
                      setOpen(false);
                      navigate('/login');
                    }}
                  >
                    Masuk ke Akun
                  </Button>
                  <Button
                    variant="primary"
                    size="md"
                    className="w-full shadow-md shadow-purple-200"
                    icon={ArrowRight}
                    iconPosition="right"
                    onClick={() => {
                      setOpen(false);
                      navigate('/register');
                    }}
                  >
                    Daftar Gratis
                  </Button>
                </>
              )}
            </div>
          </SheetContent>
        </Sheet>
      </header>
    </section>
  );
}
