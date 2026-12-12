import React, { useState } from 'react';
import { GraduationCap, Search, Users, Plus, Edit2, Trash2 } from 'lucide-react';
import { useApi } from '../../hooks/useApi';
import { adminAPI, categoryAPI } from '../../utils/api';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { toast } from '../../components/ui/Toast';

export default function AdminClassesPage() {
  const [search, setSearch] = useState('');
  const [selectedClass, setSelectedClass] = useState(null);
  const [showMembersModal, setShowMembersModal] = useState(false);
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingClass, setEditingClass] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    nama_kelas: '',
    deskripsi: '',
    kode_kelas: '',
    id_pengajar: '',
    id_kategori: '',
  });

  const { data: classesData, loading, refetch } = useApi(
    () => adminAPI.getAllClasses({ search }),
    [search]
  );

  const { data: teachersData } = useApi(
    () => adminAPI.getAllUsers({ role: 'teacher' }),
    []
  );

  const { data: categoriesData } = useApi(() => categoryAPI.getAll({ limit: 50 }), []);

  const { data: membersData, loading: loadingMembers } = useApi(
    () => (selectedClass ? adminAPI.getClassMembers(selectedClass.id) : Promise.resolve({ data: [] })),
    [selectedClass],
    { enabled: !!selectedClass }
  );

  const classes = Array.isArray(classesData)
    ? classesData
    : classesData?.data?.classes || classesData?.classes || [];
  const teachers = Array.isArray(teachersData)
    ? teachersData
    : teachersData?.data || [];
  const categories = Array.isArray(categoriesData)
    ? categoriesData
    : categoriesData?.data?.categories || categoriesData?.categories || [];
  const members = Array.isArray(membersData)
    ? membersData
    : membersData?.data || [];

  const handleOpenMembers = (cls) => {
    setSelectedClass(cls);
    setShowMembersModal(true);
  };

  const handleOpenCreate = () => {
    setEditingClass(null);
    setFormData({
      nama_kelas: '',
      deskripsi: '',
      kode_kelas: '',
      id_pengajar: teachers[0]?.id ? String(teachers[0].id) : '',
      id_kategori: categories[0]?.id_kategori ? String(categories[0].id_kategori) : '',
    });
    setShowFormModal(true);
  };

  const handleOpenEdit = (cls) => {
    setEditingClass(cls);
    setFormData({
      nama_kelas: cls.name || '',
      deskripsi: cls.description || '',
      kode_kelas: cls.code || '',
      id_pengajar: cls.teacherId ? String(cls.teacherId) : '',
      id_kategori: cls.categoryId ? String(cls.categoryId) : '',
    });
    setShowFormModal(true);
  };

  const handleSaveClass = async (e) => {
    e.preventDefault();
    if (!formData.nama_kelas.trim() || !formData.id_pengajar) {
      toast.error('Nama kelas dan pengajar wajib diisi');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        nama_kelas: formData.nama_kelas.trim(),
        deskripsi: formData.deskripsi.trim() || null,
        kode_kelas: formData.kode_kelas.trim().toUpperCase() || undefined,
        id_pengajar: parseInt(formData.id_pengajar, 10),
        id_kategori: formData.id_kategori ? parseInt(formData.id_kategori, 10) : null,
      };

      if (editingClass) {
        await adminAPI.updateClass(editingClass.id, payload);
        toast.success('Kelas berhasil diupdate');
      } else {
        await adminAPI.createClass(payload);
        toast.success('Kelas berhasil dibuat');
      }
      setShowFormModal(false);
      refetch();
    } catch (err) {
      toast.error(err.data?.message || err.message || 'Gagal menyimpan kelas');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteClass = async (cls) => {
    if (!window.confirm(`Yakin ingin menghapus kelas "${cls.name}"? Semua kuis di kelas ini akan terhapus.`)) {
      return;
    }
    try {
      await adminAPI.deleteClass(cls.id);
      toast.success('Kelas berhasil dihapus');
      refetch();
    } catch (err) {
      toast.error(err.data?.message || err.message || 'Gagal menghapus kelas');
    }
  };

  if (loading) {
    return <div className="p-8 text-center">Memuat kelas...</div>;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <GraduationCap className="w-7 h-7 text-purple-600" />
            Pengelolaan Kelas
          </h1>
          <p className="text-sm text-slate-500 mt-1">Kelola semua kelas dan pengajar dalam sistem</p>
        </div>
        <Button variant="primary" size="md" icon={Plus} onClick={handleOpenCreate}>
          Tambah Kelas
        </Button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
        <input
          type="text"
          placeholder="Cari kelas atau pengajar..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
        />
      </div>

      {/* Classes List */}
      {classes.length > 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 uppercase">Nama Kelas</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 uppercase">Kode</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 uppercase">Pengajar</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 uppercase">Anggota</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 uppercase">Kuis</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 uppercase">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {classes.map((cls) => (
                  <tr key={cls.id} className="hover:bg-slate-50">
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-900">{cls.name}</div>
                      {cls.description && (
                        <div className="text-xs text-slate-500 line-clamp-1">{cls.description}</div>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <code className="text-sm bg-purple-50 text-purple-700 px-2 py-1 rounded font-mono">
                        {cls.code}
                      </code>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-slate-900">{cls.teacherName}</div>
                      <div className="text-xs text-slate-500">{cls.teacherEmail}</div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">{cls.memberCount || 0}</td>
                    <td className="px-6 py-4 text-sm text-slate-600">{cls.quizCount || 0}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          icon={Users}
                          onClick={() => handleOpenMembers(cls)}
                        >
                          Anggota
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          icon={Edit2}
                          onClick={() => handleOpenEdit(cls)}
                          title="Edit kelas"
                        />
                        <Button
                          variant="outline"
                          size="sm"
                          icon={Trash2}
                          onClick={() => handleDeleteClass(cls)}
                          className="text-red-600 hover:bg-red-50"
                          title="Hapus kelas"
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-slate-200">
          <GraduationCap className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-slate-900 mb-2">Belum Ada Kelas</h3>
          <p className="text-sm text-slate-500 mb-4">Buat kelas pertama atau tunggu pengajar membuat kelas</p>
          <Button variant="primary" size="md" icon={Plus} onClick={handleOpenCreate}>
            Tambah Kelas
          </Button>
        </div>
      )}

      {/* Create/Edit Class Modal */}
      <Modal
        isOpen={showFormModal}
        onClose={() => setShowFormModal(false)}
        title={editingClass ? 'Edit Kelas' : 'Tambah Kelas Baru'}
        size="md"
      >
        <form onSubmit={handleSaveClass} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Nama Kelas *</label>
            <input
              type="text"
              required
              value={formData.nama_kelas}
              onChange={(e) => setFormData({ ...formData, nama_kelas: e.target.value })}
              placeholder="Contoh: Matematika Kelas X-A"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Pengajar *</label>
            <select
              required
              value={formData.id_pengajar}
              onChange={(e) => setFormData({ ...formData, id_pengajar: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
            >
              <option value="">-- Pilih Pengajar --</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name || t.nama} ({t.email})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Kategori</label>
              <select
                value={formData.id_kategori}
                onChange={(e) => setFormData({ ...formData, id_kategori: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
              >
                <option value="">-- Pilih Kategori --</option>
                {categories.map((cat) => (
                  <option key={cat.id_kategori} value={cat.id_kategori}>
                    {cat.nama_kategori}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Kode Kelas</label>
              <input
                type="text"
                value={formData.kode_kelas}
                onChange={(e) => setFormData({ ...formData, kode_kelas: e.target.value.toUpperCase() })}
                placeholder="Auto jika kosong"
                maxLength={10}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 font-mono uppercase"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Deskripsi</label>
            <textarea
              rows={3}
              value={formData.deskripsi}
              onChange={(e) => setFormData({ ...formData, deskripsi: e.target.value })}
              placeholder="Deskripsi singkat kelas..."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setShowFormModal(false)} className="flex-1">
              Batal
            </Button>
            <Button type="submit" variant="primary" isLoading={submitting} className="flex-1">
              {editingClass ? 'Simpan Perubahan' : 'Buat Kelas'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Members Modal */}
      <Modal
        isOpen={showMembersModal}
        onClose={() => {
          setShowMembersModal(false);
          setSelectedClass(null);
        }}
        title={`Anggota: ${selectedClass?.name || ''}`}
        size="lg"
      >
        <div className="space-y-4">
          {loadingMembers ? (
            <div className="text-center py-8 text-slate-500">Memuat anggota...</div>
          ) : members.length > 0 ? (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {members.map((member) => (
                <div
                  key={member.id}
                  className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-200"
                >
                  <div>
                    <div className="font-semibold text-slate-900">{member.name}</div>
                    <div className="text-sm text-slate-500">{member.email}</div>
                    <div className="text-xs text-slate-400 mt-1">
                      Bergabung: {new Date(member.joinedAt).toLocaleDateString('id-ID')}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-slate-500">
              <Users className="w-12 h-12 text-slate-300 mx-auto mb-2" />
              <p>Belum ada anggota</p>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
