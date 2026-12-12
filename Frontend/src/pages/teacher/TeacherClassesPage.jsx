import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GraduationCap, Plus, Trash2, Edit2, Search, Users, X, ArrowRight } from 'lucide-react';
import { useApi } from '../../hooks/useApi';
import { teacherAPI, classAPI } from '../../utils/api';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Badge from '../../components/ui/Badge';
import { toast } from '../../components/ui/Toast';

export default function TeacherClassesPage() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showMembersModal, setShowMembersModal] = useState(false);
  const [selectedClass, setSelectedClass] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    nama_kelas: '',
    deskripsi: '',
  });

  // FIX: Use teacherAPI instead of classAPI for getting teacher's classes
  const { data: classesData, loading, error, refetch } = useApi(
    () => teacherAPI.getClasses({ search: searchTerm }),
    [searchTerm]
  );

  const { data: membersData, loading: loadingMembers, refetch: refetchMembers } = useApi(
    () => selectedClass ? classAPI.getMembers(selectedClass.id_kelas) : Promise.resolve({ data: [] }),
    [selectedClass]
  );

  // Parse data with multiple fallbacks to prevent undefined errors
  const classes = Array.isArray(classesData)
    ? classesData
    : Array.isArray(classesData?.data?.classes)
      ? classesData.data.classes
      : Array.isArray(classesData?.classes)
        ? classesData.classes
        : Array.isArray(classesData?.data)
          ? classesData.data
          : [];

  const members = Array.isArray(membersData)
    ? membersData
    : Array.isArray(membersData?.data?.members)
      ? membersData.data.members
      : Array.isArray(membersData?.members)
        ? membersData.members
        : Array.isArray(membersData?.data)
          ? membersData.data
          : [];

  const filteredClasses = Array.isArray(classes) 
    ? classes.filter(cls => {
        const className = cls.nama_kelas || cls.name || '';
        return className.toLowerCase().includes(searchTerm.toLowerCase());
      })
    : [];

  const handleOpenCreateModal = () => {
    setFormData({ nama_kelas: '', deskripsi: '' });
    setShowCreateModal(true);
  };

  const handleOpenEditModal = (cls) => {
    setSelectedClass(cls);
    setFormData({
      nama_kelas: cls.nama_kelas || cls.name || '',
      deskripsi: cls.deskripsi || cls.description || '',
    });
    setShowEditModal(true);
  };

  const handleOpenMembersModal = (cls) => {
    setSelectedClass(cls);
    setShowMembersModal(true);
  };

  const handleCreateClass = async (e) => {
    e.preventDefault();
    if (!formData.nama_kelas.trim()) {
      toast.error('Nama kelas wajib diisi');
      return;
    }

    setSubmitting(true);
    try {
      // Use teacherAPI for creating class
      await teacherAPI.createClass(formData);
      toast.success('Kelas berhasil dibuat!');
      setShowCreateModal(false);
      setFormData({ nama_kelas: '', deskripsi: '' });
      refetch();
    } catch (error) {
      console.error('Create class error:', error);
      toast.error(error.message || 'Gagal membuat kelas');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateClass = async (e) => {
    e.preventDefault();
    if (!formData.nama_kelas.trim()) {
      toast.error('Nama kelas wajib diisi');
      return;
    }

    setSubmitting(true);
    try {
      // Use classAPI for updating (generic endpoint)
      await classAPI.update(selectedClass.id_kelas, formData);
      toast.success('Kelas berhasil diupdate');
      setShowEditModal(false);
      setSelectedClass(null);
      refetch();
    } catch (error) {
      console.error('Update class error:', error);
      toast.error(error.message || 'Gagal mengupdate kelas');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteClass = async (cls) => {
    if (!window.confirm(`Yakin ingin menghapus kelas "${cls.nama_kelas || cls.name}"? Semua kuis di kelas ini akan terhapus.`)) {
      return;
    }

    try {
      // Use teacherAPI for deleting
      await teacherAPI.deleteClass(cls.id_kelas);
      toast.success('Kelas berhasil dihapus');
      refetch();
    } catch (error) {
      console.error('Delete class error:', error);
      toast.error(error.message || 'Gagal menghapus kelas');
    }
  };

  const handleRemoveMember = async (memberId) => {
    if (!window.confirm('Yakin ingin mengeluarkan anggota ini dari kelas?')) {
      return;
    }

    try {
      await classAPI.removeMember(selectedClass.id_kelas, memberId);
      toast.success('Anggota berhasil dikeluarkan');
      refetchMembers();
    } catch (error) {
      console.error('Remove member error:', error);
      toast.error(error.message || 'Gagal mengeluarkan anggota');
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
        <div>Memuat kelas...</div>
      </div>
    );
  }

  if (error) {
    console.error('TeacherClassesPage - Error:', error);
    return (
      <div className="p-8 text-center">
        <div className="text-red-600 mb-4">
          <div className="font-bold mb-2">Error: {error.message || 'Gagal memuat data kelas'}</div>
          <div className="text-sm text-slate-600">
            {error.status && `Status: ${error.status}`}
          </div>
          {error.data && (
            <pre className="mt-4 p-4 bg-slate-100 rounded text-left text-xs overflow-auto">
              {JSON.stringify(error.data, null, 2)}
            </pre>
          )}
        </div>
        <Button onClick={refetch}>Coba Lagi</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <GraduationCap className="w-7 h-7 text-purple-600" />
            Kelas Saya
          </h1>
          <p className="text-sm text-slate-500 mt-1">Kelola kelas dan anggota kelas Anda</p>
        </div>
        <Button variant="primary" size="md" icon={Plus} onClick={handleOpenCreateModal}>
          Buat Kelas Baru
        </Button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
        <input
          type="text"
          placeholder="Cari kelas..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
        />
      </div>

      {/* Classes Grid */}
      {filteredClasses.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredClasses.map((cls) => (
            <div key={cls.id_kelas} className="bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow overflow-hidden">
              {/* Click to open detail */}
              <div 
                className="bg-gradient-to-br from-purple-600 to-blue-600 p-6 text-white cursor-pointer hover:from-purple-700 hover:to-blue-700 transition-colors"
                onClick={() => navigate(`/teacher/class-detail?classId=${cls.id_kelas}`)}
              >
                <div className="flex items-start justify-between mb-3">
                  <Badge variant="white" size="sm">{cls.kode_kelas}</Badge>
                  <div className="flex items-center gap-1 text-sm">
                    <Users className="w-4 h-4" />
                    <span>{cls.jumlah_anggota || 0}</span>
                  </div>
                </div>
                <h3 className="text-xl font-bold mb-2">{cls.nama_kelas || cls.name || 'Unnamed Class'}</h3>
                <p className="text-sm text-purple-100 line-clamp-2">
                  {cls.deskripsi || cls.description || 'Tidak ada deskripsi'}
                </p>
                <div className="mt-4 flex items-center gap-2 text-sm text-purple-100">
                  <ArrowRight className="w-4 h-4" />
                  <span>Klik untuk lihat detail & kuis</span>
                </div>
              </div>

              <div className="p-4 flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  icon={Users}
                  onClick={() => handleOpenMembersModal(cls)}
                  className="flex-1"
                >
                  Anggota
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  icon={Edit2}
                  onClick={() => handleOpenEditModal(cls)}
                />
                <Button
                  variant="outline"
                  size="sm"
                  icon={Trash2}
                  onClick={() => handleDeleteClass(cls)}
                  className="text-red-600 hover:bg-red-50"
                />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-slate-200">
          <GraduationCap className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-slate-900 mb-2">Belum Ada Kelas</h3>
          <p className="text-sm text-slate-500 mb-6">Buat kelas pertama Anda untuk memulai</p>
          <Button variant="primary" size="md" icon={Plus} onClick={handleOpenCreateModal}>
            Buat Kelas
          </Button>
        </div>
      )}

      {/* Create Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Buat Kelas Baru"
      >
        <form onSubmit={handleCreateClass} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Nama Kelas *</label>
            <input
              type="text"
              value={formData.nama_kelas}
              onChange={(e) => setFormData({ ...formData, nama_kelas: e.target.value })}
              placeholder="Contoh: Matematika 10A"
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Deskripsi</label>
            <textarea
              value={formData.deskripsi}
              onChange={(e) => setFormData({ ...formData, deskripsi: e.target.value })}
              placeholder="Deskripsi kelas (opsional)"
              rows={3}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
            />
          </div>
          <div className="flex gap-3 pt-2">
            <Button variant="outline" onClick={() => setShowCreateModal(false)} className="flex-1">
              Batal
            </Button>
            <Button variant="primary" type="submit" disabled={submitting} className="flex-1">
              {submitting ? 'Menyimpan...' : 'Buat Kelas'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Modal */}
      <Modal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        title="Edit Kelas"
      >
        <form onSubmit={handleUpdateClass} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Nama Kelas *</label>
            <input
              type="text"
              value={formData.nama_kelas}
              onChange={(e) => setFormData({ ...formData, nama_kelas: e.target.value })}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Deskripsi</label>
            <textarea
              value={formData.deskripsi}
              onChange={(e) => setFormData({ ...formData, deskripsi: e.target.value })}
              rows={3}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
            />
          </div>
          <div className="flex gap-3 pt-2">
            <Button variant="outline" onClick={() => setShowEditModal(false)} className="flex-1">
              Batal
            </Button>
            <Button variant="primary" type="submit" disabled={submitting} className="flex-1">
              {submitting ? 'Menyimpan...' : 'Update'}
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
        title={`Anggota Kelas: ${selectedClass?.nama_kelas || ''}`}
        size="lg"
      >
        <div className="space-y-4">
          {selectedClass && (
            <div className="p-3 bg-purple-50 border border-purple-200 rounded-lg">
              <div className="text-sm text-purple-900">
                <span className="font-semibold">Kode Kelas:</span> {selectedClass.kode_kelas}
              </div>
              <div className="text-xs text-purple-700 mt-1">
                Bagikan kode ini kepada siswa untuk bergabung ke kelas
              </div>
            </div>
          )}

          {loadingMembers ? (
            <div className="text-center py-8 text-slate-500">Memuat anggota...</div>
          ) : members.length > 0 ? (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {members.map((member) => (
                <div
                  key={member.id || member.userId}
                  className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-200"
                >
                  <div>
                    <div className="font-semibold text-slate-900">{member.name || member.nama}</div>
                    <div className="text-sm text-slate-500">{member.email}</div>
                    <div className="text-xs text-slate-400 mt-1">
                      Bergabung: {new Date(member.joinedAt || member.tanggal_gabung).toLocaleDateString('id-ID')}
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    icon={X}
                    onClick={() => handleRemoveMember(member.id || member.id_anggota)}
                    className="text-red-600 hover:bg-red-50"
                  >
                    Keluarkan
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-slate-500">
              <Users className="w-12 h-12 text-slate-300 mx-auto mb-2" />
              <p>Belum ada anggota di kelas ini</p>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
