import React, { useState } from 'react';
import { GraduationCap, Search, Users, BookOpen } from 'lucide-react';
import { useApi } from '../../hooks/useApi';
import { adminAPI } from '../../utils/api';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';

export default function AdminClassesPage() {
  const [search, setSearch] = useState('');
  const [selectedClass, setSelectedClass] = useState(null);
  const [showMembersModal, setShowMembersModal] = useState(false);

  const { data: classesData, loading } = useApi(
    () => adminAPI.getAllClasses({ search }),
    [search]
  );

  const { data: membersData, loading: loadingMembers } = useApi(
    () => selectedClass ? adminAPI.getClassMembers(selectedClass.id) : Promise.resolve({ data: [] }),
    [selectedClass],
    { enabled: !!selectedClass }
  );

  const classes = classesData?.data?.classes || classesData?.classes || [];
  const members = membersData?.data || membersData || [];

  const handleOpenMembers = (cls) => {
    setSelectedClass(cls);
    setShowMembersModal(true);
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
            Semua Kelas
          </h1>
          <p className="text-sm text-slate-500 mt-1">Lihat semua kelas dari semua pengajar</p>
        </div>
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
                      <Button
                        variant="outline"
                        size="sm"
                        icon={Users}
                        onClick={() => handleOpenMembers(cls)}
                      >
                        Lihat Anggota
                      </Button>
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
          <p className="text-sm text-slate-500">Kelas akan muncul di sini setelah pengajar membuat kelas</p>
        </div>
      )}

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
