import { col, getNextSequence } from '../database/connection.js';

// Get all categories
export async function getAllCategories(req, res) {
  try {
    const { page = 1, limit = 10 } = req.query;

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, parseInt(limit) || 10);
    const offset = (pageNum - 1) * limitNum;

    const [total, categories] = await Promise.all([
      col('categories').countDocuments(),
      col('categories')
        .find({}, { projection: { _id: 0, id_kategori: 1, nama_kategori: 1, deskripsi: 1, created_at: 1 } })
        .sort({ id_kategori: 1 })
        .skip(offset)
        .limit(limitNum)
        .toArray(),
    ]);

    res.json({
      success: true,
      message: 'Daftar kategori berhasil diambil',
      data: {
        categories,
        pagination: {
          current_page: pageNum,
          per_page: limitNum,
          total,
          total_pages: Math.ceil(total / limitNum),
        },
      },
    });
  } catch (error) {
    console.error('Get all categories error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil daftar kategori',
      data: null,
    });
  }
}

// Get category by ID
export async function getCategoryById(req, res) {
  try {
    const categoryId = Number(req.params.id);

    const category = await col('categories').findOne(
      { id_kategori: categoryId },
      { projection: { _id: 0, id_kategori: 1, nama_kategori: 1, deskripsi: 1, created_at: 1 } }
    );

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Kategori tidak ditemukan',
        data: null,
      });
    }

    res.json({
      success: true,
      message: 'Kategori berhasil diambil',
      data: category,
    });
  } catch (error) {
    console.error('Get category by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil kategori',
      data: null,
    });
  }
}

// Create category (admin only)
export async function createCategory(req, res) {
  try {
    const { nama_kategori, deskripsi } = req.body;

    const existingCategory = await col('categories').findOne(
      { nama_kategori },
      { projection: { id_kategori: 1 } }
    );

    if (existingCategory) {
      return res.status(409).json({
        success: false,
        message: 'Kategori sudah ada',
        data: null,
      });
    }

    const id_kategori = await getNextSequence('categories');

    await col('categories').insertOne({
      id_kategori,
      nama_kategori,
      deskripsi: deskripsi || null,
      created_at: new Date(),
    });

    res.status(201).json({
      success: true,
      message: 'Kategori berhasil dibuat',
      data: {
        id_kategori,
        nama_kategori,
        deskripsi: deskripsi || null,
      },
    });
  } catch (error) {
    console.error('Create category error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat membuat kategori',
      data: null,
    });
  }
}

// Update category (admin only)
export async function updateCategory(req, res) {
  try {
    const categoryId = Number(req.params.id);
    const { nama_kategori, deskripsi } = req.body;

    const category = await col('categories').findOne(
      { id_kategori: categoryId },
      { projection: { id_kategori: 1 } }
    );

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Kategori tidak ditemukan',
        data: null,
      });
    }

    if (nama_kategori) {
      const existingCategory = await col('categories').findOne(
        { nama_kategori, id_kategori: { $ne: categoryId } },
        { projection: { id_kategori: 1 } }
      );

      if (existingCategory) {
        return res.status(409).json({
          success: false,
          message: 'Nama kategori sudah digunakan',
          data: null,
        });
      }
    }

    const updateFields = {};
    if (nama_kategori) updateFields.nama_kategori = nama_kategori;
    if (deskripsi !== undefined) updateFields.deskripsi = deskripsi || null;

    if (Object.keys(updateFields).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Tidak ada data yang diupdate',
        data: null,
      });
    }

    await col('categories').updateOne(
      { id_kategori: categoryId },
      { $set: updateFields }
    );

    const updatedCategory = await col('categories').findOne(
      { id_kategori: categoryId },
      { projection: { _id: 0, id_kategori: 1, nama_kategori: 1, deskripsi: 1 } }
    );

    res.json({
      success: true,
      message: 'Kategori berhasil diupdate',
      data: updatedCategory,
    });
  } catch (error) {
    console.error('Update category error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengupdate kategori',
      data: null,
    });
  }
}

// Delete category (admin only)
export async function deleteCategory(req, res) {
  try {
    const categoryId = Number(req.params.id);

    const category = await col('categories').findOne(
      { id_kategori: categoryId },
      { projection: { id_kategori: 1 } }
    );

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Kategori tidak ditemukan',
        data: null,
      });
    }

    // Replicate ON DELETE SET NULL on classes.id_kategori
    await col('classes').updateMany(
      { id_kategori: categoryId },
      { $set: { id_kategori: null, updated_at: new Date() } }
    );

    await col('categories').deleteOne({ id_kategori: categoryId });

    res.json({
      success: true,
      message: 'Kategori berhasil dihapus',
      data: null,
    });
  } catch (error) {
    console.error('Delete category error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat menghapus kategori',
      data: null,
    });
  }
}
