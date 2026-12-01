import React, { useState, useEffect } from 'react';
import { GraduationCap, Plus, Trash2, Edit2, Search } from 'lucide-react';
import { teacherAPI } from '../../utils/api';
import Button from '../../components/ui/Button';

export default function TeacherClassesPage() {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [newClass, setNewClass] = useState({ nama_kelas: '', deskripsi: '' });

  useEffect(() => {
    fetchClasses();
  }, []);

  const fetchClasses = async () => {
    try {
      setLoading(true);
      const response = await teacherAPI.getClasses({ search: searchTerm });
      setClasses(response.data || []);
      setError(null);
    } catch (err) {
      setError(err.message || 'Gagal mengambil kelas');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddClass = async (e) => {
    e.preventDefault();
    if (!newClass.nama_kelas.trim()) return;

    try {
      setSubmitting(true);
      const response = await teacherAPI.createClass(newClass);
      setClasses([...classes, response.data]);
      setNewClass({ nama_kelas: '', deskripsi: '' });
      setShowForm(false);
      setError(null);
    } catch (err) {
      setError('Gagal menambahkan kelas');
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (classId) => {
    if (window.confirm('Apakah Anda yakin ingin menghapus kelas ini?')) {
      try {
        await teacherAPI.deleteClass(classId);
        setClasses(classes.filter(c => c.id_kelas !== classId));
      } catch (err) {
        setError('Gagal menghapus kelas');
      }
    }
  };

  const filteredClasses = classes.filter(cls =>
    (cls.nama_kelas || cls.name || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) return <div className="p-8 text-center">Loading...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2 text-slate-900">
            <GraduationCap className="w-8 h-8" />
            Kelas Saya
          </h1>
          <p className="text-slate-600 mt-2">Kelola semua kelas yang Anda ajar</p>
        </div>
        <Button
          variant="primary"
          size="md"
          icon={Plus}
          onClick={() => setShowForm(!showForm)}
        >
          Buat Kelas
        </Button>
      </div>

      {error && (
        <div className="p-4 bg-red-100 text-red-700 rounded-lg border border-red-300">
          {error}
        </div>
      )}

      {showForm && (
        <form onSubmit={handleAddClass} className="p-6 bg-slate-50 rounded-lg border border-slate-200 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-900 mb-2">Nama Kelas</label>
            <input
              type="text"
              placeholder="Contoh: Biologi 10A"
              value={newClass.nama_kelas}
              onChange={(e) => setNewClass({ ...newClass, nama_kelas: e.target.value })}
              className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-900 mb-2">Deskripsi (Opsional)</label>
            <textarea
              placeholder="Deskripsi kelas..."
              value={newClass.deskripsi}
              onChange={(e) => setNewClass({ ...newClass, deskripsi: e.target.value })}
              className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
              rows="3"
            />
          </div>
          <div className="flex gap-2">
            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={submitting}
            >
              {submitting ? 'Menyimpan...' : 'Buat Kelas'}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => setShowForm(false)}
            >
              Batal
            </Button>
          </div>
        </form>
      )}

      <div className="mb-6 flex gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="Cari kelas..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredClasses.length > 0 ? (
          filteredClasses.map((cls) => (
            <div key={cls.id_kelas} className="bg-white p-6 rounded-lg shadow-sm border border-slate-200 hover:shadow-md transition-shadow">
              <h3 className="font-semibold text-lg mb-2 text-slate-900">{cls.nama_kelas}</h3>
              <p className="text-slate-600 text-sm mb-4 line-clamp-2">{cls.deskripsi}</p>
              <div className="text-xs text-slate-500 mb-4">
                Kode: <span className="font-mono font-bold text-purple-600">{cls.kode_kelas}</span>
              </div>
              <div className="flex gap-2">
                <button className="flex-1 flex items-center justify-center gap-2 p-2.5 hover:bg-slate-100 rounded-lg transition text-slate-700 font-medium border border-slate-200">
                  <Edit2 className="w-4 h-4" />
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(cls.id_kelas)}
                  className="flex-1 flex items-center justify-center gap-2 p-2.5 hover:bg-red-100 rounded-lg transition text-red-600 font-medium border border-slate-200"
                >
                  <Trash2 className="w-4 h-4" />
                  Hapus
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-full p-12 text-center bg-slate-50 rounded-lg border border-dashed border-slate-300">
            <GraduationCap className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-600 font-medium">Tidak ada kelas ditemukan</p>
            <p className="text-slate-500 text-sm mt-1">Mulai dengan membuat kelas baru</p>
          </div>
        )}
      </div>
    </div>
  );
}
