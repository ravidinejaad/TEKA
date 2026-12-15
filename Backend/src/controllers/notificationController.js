import { col } from '../database/connection.js';

function formatTanggal(dateValue) {
  if (!dateValue) return null;
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return null;
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/**
 * Get notifications for logged-in user
 */
export const getNotifications = async (req, res) => {
  try {
    const userId = Number(req.user.id_user);
    const limitNum = parseInt(req.query.limit ?? 50, 10) || 50;
    const offsetNum = parseInt(req.query.offset ?? 0, 10) || 0;

    const [rawNotifications, unreadCount] = await Promise.all([
      col('notifications')
        .find(
          { id_user: userId },
          {
            projection: {
              _id: 0,
              id_notifikasi: 1,
              judul: 1,
              pesan: 1,
              tipe: 1,
              terbaca: 1,
              created_at: 1,
            },
          }
        )
        .sort({ created_at: -1 })
        .skip(offsetNum)
        .limit(limitNum)
        .toArray(),
      col('notifications').countDocuments({ id_user: userId, terbaca: false }),
    ]);

    const notifications = rawNotifications.map((n) => ({
      ...n,
      tanggal_format: formatTanggal(n.created_at),
    }));

    res.json({
      success: true,
      data: notifications,
      unread_count: unreadCount,
      total: notifications.length,
    });
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil notifikasi',
      error: error.message,
    });
  }
};

/**
 * Get unread notification count
 */
export const getUnreadCount = async (req, res) => {
  try {
    const userId = Number(req.user.id_user);
    const count = await col('notifications').countDocuments({
      id_user: userId,
      terbaca: false,
    });

    res.json({
      success: true,
      data: {
        unread_count: count,
        count,
      },
      unread_count: count,
      count,
    });
  } catch (error) {
    console.error('Get unread count error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menghitung notifikasi belum dibaca',
      error: error.message,
    });
  }
};

/**
 * Mark notification as read
 */
export const markAsRead = async (req, res) => {
  try {
    const notifId = Number(req.params.id);
    const userId = Number(req.user.id_user);

    const existing = await col('notifications').findOne(
      { id_notifikasi: notifId, id_user: userId },
      { projection: { id_notifikasi: 1 } }
    );

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Notifikasi tidak ditemukan',
      });
    }

    await col('notifications').updateOne(
      { id_notifikasi: notifId },
      { $set: { terbaca: true } }
    );

    res.json({
      success: true,
      message: 'Notifikasi ditandai sudah dibaca',
    });
  } catch (error) {
    console.error('Mark as read error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menandai notifikasi',
      error: error.message,
    });
  }
};

/**
 * Mark all notifications as read
 */
export const markAllAsRead = async (req, res) => {
  try {
    const userId = Number(req.user.id_user);

    await col('notifications').updateMany(
      { id_user: userId, terbaca: false },
      { $set: { terbaca: true } }
    );

    res.json({
      success: true,
      message: 'Semua notifikasi ditandai sudah dibaca',
    });
  } catch (error) {
    console.error('Mark all as read error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menandai semua notifikasi',
      error: error.message,
    });
  }
};

/**
 * Delete notification
 */
export const deleteNotification = async (req, res) => {
  try {
    const notifId = Number(req.params.id);
    const userId = Number(req.user.id_user);

    const existing = await col('notifications').findOne(
      { id_notifikasi: notifId, id_user: userId },
      { projection: { id_notifikasi: 1 } }
    );

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Notifikasi tidak ditemukan',
      });
    }

    await col('notifications').deleteOne({ id_notifikasi: notifId });

    res.json({
      success: true,
      message: 'Notifikasi berhasil dihapus',
    });
  } catch (error) {
    console.error('Delete notification error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menghapus notifikasi',
      error: error.message,
    });
  }
};

/**
 * Delete all read notifications
 */
export const deleteAllRead = async (req, res) => {
  try {
    const userId = Number(req.user.id_user);

    await col('notifications').deleteMany({
      id_user: userId,
      terbaca: true,
    });

    res.json({
      success: true,
      message: 'Semua notifikasi yang sudah dibaca berhasil dihapus',
    });
  } catch (error) {
    console.error('Delete all read error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menghapus notifikasi',
      error: error.message,
    });
  }
};

export default {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  deleteAllRead,
};
