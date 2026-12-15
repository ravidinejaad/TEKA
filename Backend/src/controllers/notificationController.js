import { query } from '../database/connection.js';

/**
 * Get notifications for logged-in user
 */
export const getNotifications = async (req, res) => {
  try {
    const userId = req.user.id_user;
    const { limit = 50, offset = 0 } = req.query;

    const notifications = await query(
      `SELECT 
        id_notifikasi,
        judul,
        pesan,
        tipe,
        terbaca,
        created_at,
        DATE_FORMAT(created_at, '%d/%m/%Y %H:%i') as tanggal_format
      FROM notifications 
      WHERE id_user = ? 
      ORDER BY created_at DESC 
      LIMIT ? OFFSET ?`,
      [userId, parseInt(limit), parseInt(offset)]
    );

    // Count unread
    const unreadResult = await query(
      'SELECT COUNT(*) as unread_count FROM notifications WHERE id_user = ? AND terbaca = FALSE',
      [userId]
    );

    res.json({
      success: true,
      data: notifications,
      unread_count: unreadResult[0]?.unread_count || 0,
      total: notifications.length
    });
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil notifikasi',
      error: error.message
    });
  }
};

/**
 * Get unread notification count
 */
export const getUnreadCount = async (req, res) => {
  try {
    const userId = req.user.id_user;

    const result = await query(
      'SELECT COUNT(*) as count FROM notifications WHERE id_user = ? AND terbaca = FALSE',
      [userId]
    );

    const count = Number(result[0]?.count || 0);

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
      error: error.message
    });
  }
};

/**
 * Mark notification as read
 */
export const markAsRead = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id_user;

    // Verify notification belongs to user
    const notifications = await query(
      'SELECT id_notifikasi FROM notifications WHERE id_notifikasi = ? AND id_user = ?',
      [id, userId]
    );

    if (!notifications || notifications.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Notifikasi tidak ditemukan'
      });
    }

    await query(
      'UPDATE notifications SET terbaca = TRUE WHERE id_notifikasi = ?',
      [id]
    );

    res.json({
      success: true,
      message: 'Notifikasi ditandai sudah dibaca'
    });
  } catch (error) {
    console.error('Mark as read error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menandai notifikasi',
      error: error.message
    });
  }
};

/**
 * Mark all notifications as read
 */
export const markAllAsRead = async (req, res) => {
  try {
    const userId = req.user.id_user;

    await query(
      'UPDATE notifications SET terbaca = TRUE WHERE id_user = ? AND terbaca = FALSE',
      [userId]
    );

    res.json({
      success: true,
      message: 'Semua notifikasi ditandai sudah dibaca'
    });
  } catch (error) {
    console.error('Mark all as read error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menandai semua notifikasi',
      error: error.message
    });
  }
};

/**
 * Delete notification
 */
export const deleteNotification = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id_user;

    // Verify notification belongs to user
    const notifications = await query(
      'SELECT id_notifikasi FROM notifications WHERE id_notifikasi = ? AND id_user = ?',
      [id, userId]
    );

    if (!notifications || notifications.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Notifikasi tidak ditemukan'
      });
    }

    await query('DELETE FROM notifications WHERE id_notifikasi = ?', [id]);

    res.json({
      success: true,
      message: 'Notifikasi berhasil dihapus'
    });
  } catch (error) {
    console.error('Delete notification error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menghapus notifikasi',
      error: error.message
    });
  }
};

/**
 * Delete all read notifications
 */
export const deleteAllRead = async (req, res) => {
  try {
    const userId = req.user.id_user;

    await query(
      'DELETE FROM notifications WHERE id_user = ? AND terbaca = TRUE',
      [userId]
    );

    res.json({
      success: true,
      message: 'Semua notifikasi yang sudah dibaca berhasil dihapus'
    });
  } catch (error) {
    console.error('Delete all read error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menghapus notifikasi',
      error: error.message
    });
  }
};

export default {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  deleteAllRead
};
