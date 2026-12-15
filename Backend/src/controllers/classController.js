import { col, getNextSequence, transaction, escapeRegex } from '../database/connection.js';
import { deleteClassCascade } from '../database/cascadeHelper.js';
import { generateRandomCode } from '../utils/stringUtils.js';
import { notifyClassTeacher } from '../utils/notificationHelper.js';

// Create class (teacher only)
export async function createClass(req, res) {
  try {
    const teacherId = Number(req.user.id_user);
    const { nama_kelas, deskripsi, id_kategori } = req.body;

    // Generate unique class code
    let kode_kelas;
    let isUnique = false;
    while (!isUnique) {
      kode_kelas = generateRandomCode(6);
      const existing = await col('classes').findOne(
        { kode_kelas },
        { projection: { id_kelas: 1 } }
      );
      if (!existing) {
        isUnique = true;
      }
    }

    const id_kelas = await getNextSequence('classes');
    const now = new Date();
    const categoryId = id_kategori ? Number(id_kategori) : null;

    await col('classes').insertOne({
      id_kelas,
      id_pengajar: teacherId,
      nama_kelas,
      kode_kelas,
      deskripsi: deskripsi || null,
      id_kategori: categoryId,
      created_at: now,
      updated_at: now,
    });

    res.status(201).json({
      success: true,
      message: 'Kelas berhasil dibuat',
      data: {
        id_kelas,
        id_pengajar: teacherId,
        nama_kelas,
        kode_kelas,
        deskripsi: deskripsi || null,
        id_kategori: categoryId,
      },
    });
  } catch (error) {
    console.error('Create class error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat membuat kelas',
      data: null,
    });
  }
}

// Get user's classes
export async function getUserClasses(req, res) {
  try {
    const userId = Number(req.user.id_user);
    const { page = 1, limit = 10 } = req.query;

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, parseInt(limit) || 10);
    const offset = (pageNum - 1) * limitNum;

    let classes;

    if (req.user.role === 'teacher') {
      classes = await col('classes')
        .find(
          { id_pengajar: userId },
          {
            projection: {
              _id: 0,
              id_kelas: 1,
              nama_kelas: 1,
              kode_kelas: 1,
              deskripsi: 1,
              id_kategori: 1,
              created_at: 1,
            },
          }
        )
        .sort({ created_at: -1 })
        .skip(offset)
        .limit(limitNum)
        .toArray();
    } else {
      const memberships = await col('class_members')
        .find({ id_user: userId }, { projection: { id_kelas: 1 } })
        .toArray();
      const classIds = memberships.map((m) => m.id_kelas);

      classes =
        classIds.length === 0
          ? []
          : await col('classes')
              .find(
                { id_kelas: { $in: classIds } },
                {
                  projection: {
                    _id: 0,
                    id_kelas: 1,
                    nama_kelas: 1,
                    deskripsi: 1,
                    id_kategori: 1,
                    id_pengajar: 1,
                    created_at: 1,
                  },
                }
              )
              .sort({ created_at: -1 })
              .skip(offset)
              .limit(limitNum)
              .toArray();
    }

    res.json({
      success: true,
      message: 'Daftar kelas berhasil diambil',
      data: {
        classes,
        pagination: {
          current_page: pageNum,
          per_page: limitNum,
        },
      },
    });
  } catch (error) {
    console.error('Get user classes error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil daftar kelas',
      data: null,
    });
  }
}

// Get class detail
export async function getClassDetail(req, res) {
  try {
    const classId = Number(req.params.id);
    const userId = Number(req.user.id_user);

    const cls = await col('classes').findOne(
      { id_kelas: classId },
      {
        projection: {
          _id: 0,
          id_kelas: 1,
          id_pengajar: 1,
          nama_kelas: 1,
          kode_kelas: 1,
          deskripsi: 1,
          id_kategori: 1,
          created_at: 1,
        },
      }
    );

    if (!cls) {
      return res.status(404).json({
        success: false,
        message: 'Kelas tidak ditemukan',
        data: null,
      });
    }

    if (req.user.role === 'teacher' && cls.id_pengajar !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses ke kelas ini',
        data: null,
      });
    }

    if (req.user.role === 'student') {
      const isMember = await col('class_members').findOne(
        { id_kelas: classId, id_user: userId },
        { projection: { id_anggota: 1 } }
      );
      if (!isMember) {
        return res.status(403).json({
          success: false,
          message: 'Anda bukan anggota kelas ini',
          data: null,
        });
      }
    }

    const [teacher, category, memberCount] = await Promise.all([
      col('users').findOne({ id_user: cls.id_pengajar }, { projection: { nama: 1 } }),
      cls.id_kategori
        ? col('categories').findOne({ id_kategori: cls.id_kategori }, { projection: { nama_kategori: 1 } })
        : null,
      col('class_members').countDocuments({ id_kelas: classId }),
    ]);

    const classData = {
      ...cls,
      nama_pengajar: teacher?.nama ?? null,
      nama_kategori: category?.nama_kategori ?? null,
      jumlah_anggota: memberCount,
      total_members: memberCount,
    };

    if (req.user.role === 'student') {
      delete classData.kode_kelas;
    }

    res.json({
      success: true,
      message: 'Detail kelas berhasil diambil',
      data: classData,
    });
  } catch (error) {
    console.error('Get class detail error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil detail kelas',
      data: null,
    });
  }
}

// Update class (teacher only)
export async function updateClass(req, res) {
  try {
    const classId = Number(req.params.id);
    const teacherId = Number(req.user.id_user);
    const { nama_kelas, deskripsi, id_kategori } = req.body;

    const classData = await col('classes').findOne(
      { id_kelas: classId },
      { projection: { id_pengajar: 1 } }
    );

    if (!classData) {
      return res.status(404).json({
        success: false,
        message: 'Kelas tidak ditemukan',
        data: null,
      });
    }

    if (classData.id_pengajar !== teacherId) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses untuk mengubah kelas ini',
        data: null,
      });
    }

    const updateFields = {};
    if (nama_kelas) updateFields.nama_kelas = nama_kelas;
    if (deskripsi !== undefined) updateFields.deskripsi = deskripsi || null;
    if (id_kategori !== undefined) updateFields.id_kategori = id_kategori ? Number(id_kategori) : null;

    if (Object.keys(updateFields).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Tidak ada data yang diupdate',
        data: null,
      });
    }

    updateFields.updated_at = new Date();

    await col('classes').updateOne(
      { id_kelas: classId },
      { $set: updateFields }
    );

    const updatedClass = await col('classes').findOne(
      { id_kelas: classId },
      {
        projection: {
          _id: 0,
          id_kelas: 1,
          nama_kelas: 1,
          kode_kelas: 1,
          deskripsi: 1,
          id_kategori: 1,
        },
      }
    );

    res.json({
      success: true,
      message: 'Kelas berhasil diupdate',
      data: updatedClass,
    });
  } catch (error) {
    console.error('Update class error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengupdate kelas',
      data: null,
    });
  }
}

// Delete class (teacher only)
export async function deleteClass(req, res) {
  try {
    const classId = Number(req.params.id);
    const teacherId = Number(req.user.id_user);

    const classData = await col('classes').findOne(
      { id_kelas: classId },
      { projection: { id_pengajar: 1 } }
    );

    if (!classData) {
      return res.status(404).json({
        success: false,
        message: 'Kelas tidak ditemukan',
        data: null,
      });
    }

    if (classData.id_pengajar !== teacherId) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses untuk menghapus kelas ini',
        data: null,
      });
    }

    await transaction(async (session) => {
      await deleteClassCascade(classId, session);
    });

    res.json({
      success: true,
      message: 'Kelas berhasil dihapus',
      data: null,
    });
  } catch (error) {
    console.error('Delete class error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat menghapus kelas',
      data: null,
    });
  }
}

// Join class with code (student only)
export async function joinClass(req, res) {
  try {
    const studentId = Number(req.user.id_user);
    const { kode_kelas } = req.body;
    const normalizedCode = String(kode_kelas || '').trim();

    const classData = await col('classes').findOne(
      { kode_kelas: { $regex: `^\\s*${escapeRegex(normalizedCode)}\\s*$`, $options: 'i' } },
      { projection: { id_kelas: 1, nama_kelas: 1 } }
    );

    if (!classData) {
      return res.status(404).json({
        success: false,
        message: 'Kode kelas tidak ditemukan',
        data: null,
      });
    }

    const existingMember = await col('class_members').findOne(
      { id_kelas: classData.id_kelas, id_user: studentId },
      { projection: { id_anggota: 1 } }
    );

    if (existingMember) {
      return res.status(409).json({
        success: false,
        message: 'Anda sudah menjadi anggota kelas ini',
        data: null,
      });
    }

    const id_anggota = await getNextSequence('class_members');
    await col('class_members').insertOne({
      id_anggota,
      id_kelas: classData.id_kelas,
      id_user: studentId,
      tanggal_gabung: new Date(),
    });

    // Notify class teacher about new student joining (non-blocking)
    try {
      const studentUser = await col('users').findOne(
        { id_user: studentId },
        { projection: { nama: 1 } }
      );
      const studentName = studentUser?.nama || 'Seorang siswa';
      await notifyClassTeacher(
        classData.id_kelas,
        'Siswa Baru Bergabung',
        `${studentName} telah bergabung ke kelas ${classData.nama_kelas}.`,
        'info'
      );
    } catch (notifError) {
      console.warn('Notify teacher on joinClass skipped:', notifError.message);
    }

    res.status(201).json({
      success: true,
      message: 'Berhasil bergabung dengan kelas',
      data: {
        id_kelas: classData.id_kelas,
        id_anggota,
      },
    });
  } catch (error) {
    console.error('Join class error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat bergabung dengan kelas',
      data: null,
    });
  }
}

// Get class members (teacher owner, admin, or student member)
export async function getClassMembers(req, res) {
  try {
    const classId = Number(req.params.id);
    const userId = Number(req.user.id_user);
    const { page = 1, limit = 50 } = req.query;

    const classData = await col('classes').findOne(
      { id_kelas: classId },
      { projection: { id_pengajar: 1 } }
    );

    if (!classData) {
      return res.status(404).json({
        success: false,
        message: 'Kelas tidak ditemukan',
        data: null,
      });
    }

    if (req.user.role === 'teacher' && classData.id_pengajar !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses ke kelas ini',
        data: null,
      });
    }

    if (req.user.role === 'student') {
      const isMember = await col('class_members').findOne(
        { id_kelas: classId, id_user: userId },
        { projection: { id_anggota: 1 } }
      );
      if (!isMember) {
        return res.status(403).json({
          success: false,
          message: 'Anda bukan anggota kelas ini',
          data: null,
        });
      }
    }

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, parseInt(limit) || 50);
    const offset = (pageNum - 1) * limitNum;

    const canSeeEmail = req.user.role === 'teacher' || req.user.role === 'admin';

    const [total, memberDocs] = await Promise.all([
      col('class_members').countDocuments({ id_kelas: classId }),
      col('class_members')
        .find({ id_kelas: classId })
        .sort({ tanggal_gabung: -1 })
        .skip(offset)
        .limit(limitNum)
        .toArray(),
    ]);

    const userIds = memberDocs.map((m) => m.id_user);
    const users =
      userIds.length === 0
        ? []
        : await col('users')
            .find({ id_user: { $in: userIds } }, { projection: { id_user: 1, nama: 1, email: 1 } })
            .toArray();
    const userMap = new Map(users.map((u) => [u.id_user, u]));

    const members = memberDocs
      .map((m) => {
        const u = userMap.get(m.id_user);
        if (!u) return null;
        const item = {
          id_anggota: m.id_anggota,
          id_user: u.id_user,
          nama: u.nama,
          tanggal_gabung: m.tanggal_gabung,
        };
        if (canSeeEmail) item.email = u.email;
        return item;
      })
      .filter(Boolean);

    res.json({
      success: true,
      message: 'Daftar anggota kelas berhasil diambil',
      data: {
        members,
        pagination: {
          current_page: pageNum,
          per_page: limitNum,
          total,
          total_pages: Math.ceil(total / limitNum),
        },
      },
    });
  } catch (error) {
    console.error('Get class members error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil daftar anggota',
      data: null,
    });
  }
}

// Remove class member (teacher only)
export async function removeClassMember(req, res) {
  try {
    const classId = Number(req.params.id);
    const memberId = Number(req.params.memberId);
    const teacherId = Number(req.user.id_user);

    const classData = await col('classes').findOne(
      { id_kelas: classId },
      { projection: { id_pengajar: 1 } }
    );

    if (!classData) {
      return res.status(404).json({
        success: false,
        message: 'Kelas tidak ditemukan',
        data: null,
      });
    }

    if (classData.id_pengajar !== teacherId) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses ke kelas ini',
        data: null,
      });
    }

    const member = await col('class_members').findOne(
      { id_anggota: memberId, id_kelas: classId },
      { projection: { id_anggota: 1 } }
    );

    if (!member) {
      return res.status(404).json({
        success: false,
        message: 'Anggota tidak ditemukan',
        data: null,
      });
    }

    await col('class_members').deleteOne({ id_anggota: memberId });

    res.json({
      success: true,
      message: 'Anggota berhasil dihapus dari kelas',
      data: null,
    });
  } catch (error) {
    console.error('Remove class member error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat menghapus anggota',
      data: null,
    });
  }
}
