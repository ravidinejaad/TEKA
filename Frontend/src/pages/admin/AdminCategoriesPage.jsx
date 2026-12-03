import React, { useState, useEffect } from 'react';
import { Tags, Trash2, Edit2, Plus, Search } from 'lucide-react';
import { adminAPI } from '../../utils/api';
import Button from '../../components/ui/Button';

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState(null);
  const [newCategory, setNewCategory] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const response = await adminAPI.getAllCategories({ search: searchTerm });
      setCategories(response.data || []);
      setError(null);
    } catch (err) {
      setError(err.message || 'Gagal mengambil kategori');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCategory.trim()) return;

    try {
      setSubmitting(true);
      const response = await adminAPI.createCategory({
        name: newCategory,
      });
      setCategories([...categories, response.data]);
      setNewCategory('');
      setShowForm(false);
      setError(null);
    } catch (err) {
      setError('Gagal menambahkan kategori');
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (categoryId) => {
    if (window.confirm('Apakah Anda yakin ingin menghapus kategori ini?')) {
      try {
        await adminAPI.deleteCategory(categoryId);
        setCategories(categories.filter(c => c.id !== categoryId));
      } catch (err) {
        setError('Gagal menghapus kategori');
        console.error(err);
      }
    }
  };

  const filteredCategories = categories.filter(cat =>
    (cat.name || cat.nama_kategori || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) return <div className="p-8 text-center">Loading...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2 text-slate-900">
            <Tags className="w-8 h-8" />
            Manajemen Kategori
          </h1>
          <p className="text-slate-600 mt-2">Kelola semua kategori kuis</p>
        </div>
        <Button
          variant="primary"
          size="md"
          icon={Plus}
          onClick={() => setShowForm(!showForm)}
        >
          Tambah Kategori
        </Button>
      </div>

      {error && (
        <div className="p-4 bg-red-100 text-red-700 rounded-lg border border-red-300">
          {error}
        </div>
      )}

      {showForm && (
        <form onSubmit={handleAddCategory} className="p-6 bg-slate-50 rounded-lg border border-slate-200 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-900 mb-2">
              Nama Kategori
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Masukkan nama kategori..."
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="flex-1 px-4 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                required
              />
              <Button
                type="submit"
                variant="primary"
                size="md"
                disabled={submitting}
              >
                {submitting ? 'Menyimpan...' : 'Simpan'}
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
          </div>
        </form>
      )}

      <div className="mb-6 flex gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="Cari kategori..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredCategories.length > 0 ? (
          filteredCategories.map((category) => (
            <div key={category.id} className="bg-white p-6 rounded-lg shadow-sm border border-slate-200 hover:shadow-md transition-shadow">
              <h3 className="font-semibold text-lg mb-4 text-slate-900">
                {category.name || category.nama_kategori}
              </h3>
              <div className="flex gap-2">
                <button className="flex-1 flex items-center justify-center gap-2 p-2.5 hover:bg-slate-100 rounded-lg transition text-slate-700 font-medium border border-slate-200">
                  <Edit2 className="w-4 h-4" />
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(category.id)}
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
            <Tags className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-600 font-medium">Tidak ada kategori ditemukan</p>
            <p className="text-slate-500 text-sm mt-1">Mulai dengan menambahkan kategori baru</p>
          </div>
        )}
      </div>
    </div>
  );
}
