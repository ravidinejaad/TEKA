import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft, ArrowRight, CheckCircle2, KeyRound } from 'lucide-react';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { toast } from '../../components/ui/Toast';
import { authAPI } from '../../utils/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [resetUrl, setResetUrl] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) {
      setError('Masukkan alamat email yang valid');
      return;
    }

    setError('');
    setLoading(true);
    try {
      const res = await authAPI.forgotPassword(email.trim());
      setSubmitted(true);
      setResetUrl(res?.data?.resetUrl || '');
      toast.success(res?.message || 'Permintaan reset kata sandi berhasil diproses');
    } catch (err) {
      toast.error(err.message || 'Gagal memproses permintaan reset kata sandi');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link to="/" className="inline-flex items-center gap-2.5 mb-4 group">
          <img
            src="/logo.png"
            alt="TEKA Logo"
            className="w-10 h-10 rounded-xl object-contain group-hover:scale-105 transition-transform"
          />
          <span className="font-extrabold text-2xl text-slate-900 tracking-tight">TEKA</span>
        </Link>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Lupa Kata Sandi
        </h2>
        <p className="mt-2 text-sm text-slate-500">
          Masukkan email akun Anda untuk mengatur ulang kata sandi.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4">
        <div className="bg-white py-8 px-6 shadow-quiziz-card rounded-2xl border border-slate-200/80 sm:px-10 animate-slide-up">
          {submitted ? (
            <div className="text-center space-y-5">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-bold text-slate-900">Permintaan Diproses</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {resetUrl
                    ? 'Email terdaftar ditemukan. Klik tombol di bawah ini untuk langsung membuat kata sandi baru.'
                    : 'Jika email Anda terdaftar di TEKA, instruksi pengaturan ulang kata sandi telah dikirim.'}
                </p>
              </div>

              {resetUrl && (
                <Link to={resetUrl} className="block">
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    className="w-full"
                    icon={KeyRound}
                  >
                    Atur Ulang Kata Sandi Sekarang
                  </Button>
                </Link>
              )}

              <div className="pt-2">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-purple-600 hover:text-purple-700"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Kembali ke halaman masuk
                </Link>
              </div>
            </div>
          ) : (
            <form className="space-y-5" onSubmit={handleSubmit}>
              <Input
                label="Alamat Email"
                type="email"
                placeholder="nama@email.com"
                icon={Mail}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={error}
                autoComplete="email"
                autoFocus
              />

              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full font-semibold shadow-md shadow-purple-200"
                isLoading={loading}
                icon={ArrowRight}
                iconPosition="right"
              >
                Kirim Link Reset
              </Button>

              <div className="text-center pt-2">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-purple-600"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Kembali ke halaman masuk
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
