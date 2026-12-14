import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { classAPI, teacherAPI } from '../../utils/api';
import { useClassMembersMonitor } from '../../hooks/useClassMembersMonitor';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { toast } from '../../components/ui/Toast';
import { 
  ArrowLeft,
  Trash2,
  Copy,
  CheckCircle,
  Users,
  RefreshCw
} from 'lucide-react';

export default function ManageStudentsPage() {
  const { classId } = useParams();
  const navigate = useNavigate();

  const [classData, setClassData] = useState(null);
  const [loadingClass, setLoadingClass] = useState(true);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  const handleNewMembers = useCallback((added) => {
    if (added.length === 1) {
      toast.success(`${added[0].nama || 'Siswa baru'} masuk ke kelas!`);
    } else if (added.length > 1) {
      toast.success(`${added.length} siswa baru masuk ke kelas!`);
    }
  }, []);

  const {
    members,
    totalMembers,
    loading: loadingMembers,
    refreshing: refreshingMembers,
    lastCheckedAt,
    isNewMember,
    refresh: refreshMembers,
  } = useClassMembersMonitor(classId, {
    intervalMs: 5000,
    enabled: Boolean(classId),
    onNewMembers: handleNewMembers,
  });

  useEffect(() => {
    if (classId) {
      fetchClassInfo();
    } else {
      setError('Class ID tidak ditemukan');
      setLoadingClass(false);
    }
  }, [classId]);

  const fetchClassInfo = async () => {
    try {
      setLoadingClass(true);
      setError(null);

      const classResponse = await teacherAPI.getClasses();
      const classes = classResponse?.data?.classes || classResponse?.classes || [];
      const foundClass = classes.find(c => String(c.id_kelas) === String(classId));

      if (foundClass) {
        setClassData(foundClass);
      } else {
        setError('Kelas tidak ditemukan');
      }
    } catch (err) {
      console.error('Error fetching class data:', err);
      setError(err.message || 'Gagal memuat data');
      toast.error(err.message || 'Gagal memuat data');
    } finally {
      setLoadingClass(false);
    }
  };

  const loading = loadingClass || loadingMembers;

  const handleCopyCode = () => {
    navigator.clipboard.writeText(classData.kode_kelas);
    setCopied(true);
    toast.success('Kode kelas berhasil disalin!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRemoveMember = async (memberId) => {
    if (!window.confirm('Yakin ingin mengeluarkan siswa ini dari kelas?')) return;

    try {
      await classAPI.removeMember(classId, memberId);
      toast.success('Siswa berhasil dikeluarkan');
      refreshMembers();
    } catch (error) {
      console.error('Remove member error:', error);
      toast.error('Gagal mengeluarkan siswa');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto"></div>
          <p className="mt-4 text-slate-600">Memuat data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <div className="text-red-600 mb-4">
          <p className="font-bold">Error</p>
          <p className="text-sm">{error}</p>
        </div>
        <Button onClick={() => navigate('/teacher/classes')} variant="primary">
          Kembali ke Daftar Kelas
        </Button>
      </div>
    );
  }

  if (!classData) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-600 mb-2">Kelas tidak ditemukan</p>
        <p className="text-sm text-slate-500 mb-4">Class ID: {classId}</p>
        <Button onClick={() => navigate('/teacher/classes')} variant="primary">
          Kembali ke Daftar Kelas
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate(`/teacher/class-detail?classId=${classId}`)}
          icon={ArrowLeft}
        >
          Kembali
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Kelola Siswa</h1>
          <p className="text-sm text-slate-600">{classData.nama_kelas}</p>
        </div>
      </div>

      {/* Class Code Card */}
      <div className="bg-gradient-to-br from-purple-600 to-blue-600 rounded-xl p-6 text-white shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold mb-2">Kode Kelas</h3>
            <p className="text-purple-100 text-sm mb-4">
              Bagikan kode ini kepada siswa untuk bergabung ke kelas
            </p>
            <div className="flex items-center gap-4">
              <div className="bg-white/20 backdrop-blur-sm border border-white/30 rounded-lg px-6 py-3">
                <p className="text-3xl font-bold tracking-widest">
                  {classData.kode_kelas}
                </p>
              </div>
              <Button
                variant="white"
                size="sm"
                onClick={handleCopyCode}
                icon={copied ? CheckCircle : Copy}
              >
                {copied ? 'Tersalin!' : 'Salin'}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Members List */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Users className="w-5 h-5 text-purple-600" />
                Daftar Siswa ({totalMembers || members.length})
              </h2>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Deteksi Otomatis Aktif
              </span>
            </div>
            {lastCheckedAt && (
              <p className="text-xs text-slate-500 mt-1">
                Terakhir dicek: {lastCheckedAt.toLocaleTimeString('id-ID')}
              </p>
            )}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={refreshMembers}
            disabled={refreshingMembers}
            icon={RefreshCw}
          >
            {refreshingMembers ? 'Menyegarkan...' : 'Segarkan'}
          </Button>
        </div>

        {members.length === 0 ? (
          <div className="text-center py-12 bg-slate-50 rounded-xl border-2 border-dashed border-slate-200">
            <Users className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-600 mb-2">Belum ada siswa di kelas ini</p>
            <p className="text-sm text-slate-500">
              Bagikan kode kelas <strong>{classData.kode_kelas}</strong> kepada siswa
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {members.map((member) => {
              const joinedDate = member.tanggal_gabung || member.tanggal_bergabung;
              const isNew = isNewMember(member);
              return (
                <div
                  key={member.id_user || member.id_anggota}
                  className={`border rounded-lg p-4 flex items-center justify-between gap-3 transition-all ${
                    isNew
                      ? 'bg-emerald-50/70 border-emerald-300 ring-2 ring-emerald-200'
                      : 'border-slate-200 hover:shadow-md'
                  }`}
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-12 h-12 rounded-full bg-purple-100 flex items-center justify-center shrink-0">
                      <span className="text-purple-600 font-bold text-lg">
                        {(member.nama || member.name || '?')[0].toUpperCase()}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-slate-900 truncate">
                          {member.nama || member.name || 'Unnamed'}
                        </p>
                        {isNew && (
                          <Badge variant="success" size="sm">
                            Baru Masuk
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-slate-600 truncate">
                        {member.email || 'No email'}
                      </p>
                      {joinedDate && (
                        <p className="text-xs text-slate-500 mt-0.5">
                          Bergabung: {new Date(joinedDate).toLocaleString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      )}
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleRemoveMember(member.id_anggota || member.id_user)}
                    icon={Trash2}
                    className="text-red-600 hover:bg-red-50 border-red-200 shrink-0"
                  >
                    Keluarkan
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Instructions */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
        <h3 className="font-bold text-blue-900 mb-3"> Cara Menambah Siswa:</h3>
        <ol className="list-decimal list-inside space-y-2 text-sm text-blue-800">
          <li>Salin kode kelas dengan tombol "Salin" di atas</li>
          <li>Bagikan kode tersebut kepada siswa (via WhatsApp, email, dll)</li>
          <li>Siswa login ke TEKA → Masuk ke "Kelas Saya"</li>
          <li>Siswa klik "Gabung Kelas" dan masukkan kode</li>
          <li>Siswa otomatis masuk ke kelas dan muncul di daftar ini</li>
        </ol>
      </div>
    </div>
  );
}
