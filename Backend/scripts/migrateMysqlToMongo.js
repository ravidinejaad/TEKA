import mysql from 'mysql2/promise.js';
import { MongoClient } from 'mongodb';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: join(__dirname, '..', '.env') });

const isDryRun = process.argv.includes('--dry-run');

// ============================================
// Helper Konversi Tipe Data (Preservasi NULL & Tipe Asli)
// ============================================
const toInt = (val) => (val === null || val === undefined ? null : Number.parseInt(val, 10));
const toDecimal = (val) => (val === null || val === undefined ? null : Number(val));
const toBool = (val) => (val === null || val === undefined ? null : Boolean(Number(val)));
const toDate = (val) => {
  if (val === null || val === undefined) return null;
  const d = val instanceof Date ? val : new Date(val);
  return Number.isNaN(d.getTime()) ? null : d;
};

// ============================================
// Definisi 12 Tabel, Transformasi & Index MongoDB
// ============================================
const TABLE_CONFIGS = [
  {
    name: 'users',
    pk: 'id_user',
    mapRow: (r) => ({
      id_user: toInt(r.id_user),
      nama: r.nama,
      email: r.email,
      password_hash: r.password_hash,
      role: r.role ?? 'student',
      status_aktif: toBool(r.status_aktif),
      foto_profil: r.foto_profil ?? null,
      created_at: toDate(r.created_at),
      updated_at: toDate(r.updated_at),
    }),
    indexes: [
      { key: { id_user: 1 }, options: { unique: true, name: 'uniq_id_user' } },
      { key: { email: 1 }, options: { unique: true, name: 'uniq_email' } },
      { key: { role: 1 }, options: { name: 'idx_role' } },
    ],
  },
  {
    name: 'categories',
    pk: 'id_kategori',
    mapRow: (r) => ({
      id_kategori: toInt(r.id_kategori),
      nama_kategori: r.nama_kategori,
      deskripsi: r.deskripsi ?? null,
      created_at: toDate(r.created_at),
    }),
    indexes: [
      { key: { id_kategori: 1 }, options: { unique: true, name: 'uniq_id_kategori' } },
      { key: { nama_kategori: 1 }, options: { unique: true, name: 'uniq_nama_kategori' } },
    ],
  },
  {
    name: 'classes',
    pk: 'id_kelas',
    mapRow: (r) => ({
      id_kelas: toInt(r.id_kelas),
      id_pengajar: toInt(r.id_pengajar),
      nama_kelas: r.nama_kelas,
      kode_kelas: r.kode_kelas,
      deskripsi: r.deskripsi ?? null,
      id_kategori: toInt(r.id_kategori),
      created_at: toDate(r.created_at),
      updated_at: toDate(r.updated_at),
    }),
    indexes: [
      { key: { id_kelas: 1 }, options: { unique: true, name: 'uniq_id_kelas' } },
      { key: { kode_kelas: 1 }, options: { unique: true, name: 'uniq_kode_kelas' } },
      { key: { id_pengajar: 1 }, options: { name: 'idx_pengajar' } },
      { key: { id_kategori: 1 }, options: { name: 'idx_kategori' } },
    ],
  },
  {
    name: 'class_members',
    pk: 'id_anggota',
    mapRow: (r) => ({
      id_anggota: toInt(r.id_anggota),
      id_kelas: toInt(r.id_kelas),
      id_user: toInt(r.id_user),
      tanggal_gabung: toDate(r.tanggal_gabung),
    }),
    indexes: [
      { key: { id_anggota: 1 }, options: { unique: true, name: 'uniq_id_anggota' } },
      { key: { id_kelas: 1, id_user: 1 }, options: { unique: true, name: 'uniq_member' } },
      { key: { id_kelas: 1 }, options: { name: 'idx_kelas' } },
      { key: { id_user: 1 }, options: { name: 'idx_user' } },
    ],
  },
  {
    name: 'questions',
    pk: 'id_soal',
    mapRow: (r) => ({
      id_soal: toInt(r.id_soal),
      id_pengajar: toInt(r.id_pengajar),
      pertanyaan: r.pertanyaan,
      jenis_soal: r.jenis_soal,
      multiple_choice: toBool(r.multiple_choice),
      bisa_multiple_answer: toBool(r.bisa_multiple_answer),
      kunci_jawaban: r.kunci_jawaban,
      pembahasan: r.pembahasan ?? null,
      created_at: toDate(r.created_at),
      updated_at: toDate(r.updated_at),
    }),
    indexes: [
      { key: { id_soal: 1 }, options: { unique: true, name: 'uniq_id_soal' } },
      { key: { id_pengajar: 1 }, options: { name: 'idx_pengajar' } },
      { key: { jenis_soal: 1 }, options: { name: 'idx_jenis' } },
    ],
  },
  {
    name: 'question_options',
    pk: 'id_opsi',
    mapRow: (r) => ({
      id_opsi: toInt(r.id_opsi),
      id_soal: toInt(r.id_soal),
      label_opsi: r.label_opsi ?? null,
      teks_opsi: r.teks_opsi,
      urutan: toInt(r.urutan),
    }),
    indexes: [
      { key: { id_opsi: 1 }, options: { unique: true, name: 'uniq_id_opsi' } },
      { key: { id_soal: 1 }, options: { name: 'idx_soal' } },
    ],
  },
  {
    name: 'quizzes',
    pk: 'id_kuis',
    mapRow: (r) => ({
      id_kuis: toInt(r.id_kuis),
      id_kelas: toInt(r.id_kelas),
      judul: r.judul,
      deskripsi: r.deskripsi ?? null,
      durasi_menit: toInt(r.durasi_menit),
      waktu_mulai: toDate(r.waktu_mulai),
      waktu_selesai: toDate(r.waktu_selesai),
      status: r.status ?? 'draft',
      kode_akses: r.kode_akses ?? null,
      memerlukan_kode: toBool(r.memerlukan_kode),
      bisa_coba_ulang: toBool(r.bisa_coba_ulang),
      tampilkan_jawaban: toBool(r.tampilkan_jawaban),
      tampilkan_pembahasan: toBool(r.tampilkan_pembahasan),
      acak_soal: toBool(r.acak_soal),
      acak_opsi: toBool(r.acak_opsi),
      batas_keluar: toInt(r.batas_keluar),
      created_at: toDate(r.created_at),
      updated_at: toDate(r.updated_at),
    }),
    indexes: [
      { key: { id_kuis: 1 }, options: { unique: true, name: 'uniq_id_kuis' } },
      { key: { id_kelas: 1 }, options: { name: 'idx_kelas' } },
      { key: { status: 1 }, options: { name: 'idx_status' } },
      { key: { waktu_mulai: 1 }, options: { name: 'idx_waktu_mulai' } },
      { key: { kode_akses: 1 }, options: { name: 'idx_kode_akses' } },
    ],
  },
  {
    name: 'quiz_questions',
    pk: 'id_kuis_soal',
    mapRow: (r) => ({
      id_kuis_soal: toInt(r.id_kuis_soal),
      id_kuis: toInt(r.id_kuis),
      id_soal: toInt(r.id_soal),
      bobot: toDecimal(r.bobot),
      urutan: toInt(r.urutan),
    }),
    indexes: [
      { key: { id_kuis_soal: 1 }, options: { unique: true, name: 'uniq_id_kuis_soal' } },
      { key: { id_kuis: 1, id_soal: 1 }, options: { unique: true, name: 'uniq_quiz_question' } },
      { key: { id_kuis: 1 }, options: { name: 'idx_kuis' } },
      { key: { id_soal: 1 }, options: { name: 'idx_soal' } },
    ],
  },
  {
    name: 'quiz_attempts',
    pk: 'id_percobaan',
    mapRow: (r) => ({
      id_percobaan: toInt(r.id_percobaan),
      id_kuis: toInt(r.id_kuis),
      id_user: toInt(r.id_user),
      waktu_mulai: toDate(r.waktu_mulai),
      waktu_batas: toDate(r.waktu_batas),
      waktu_kirim: toDate(r.waktu_kirim),
      skor: toDecimal(r.skor),
      status: r.status ?? 'ongoing',
      pelanggaran: toBool(r.pelanggaran),
      jumlah_keluar: toInt(r.jumlah_keluar) ?? 0,
      created_at: toDate(r.created_at),
      updated_at: toDate(r.updated_at),
    }),
    indexes: [
      { key: { id_percobaan: 1 }, options: { unique: true, name: 'uniq_id_percobaan' } },
      { key: { id_kuis: 1 }, options: { name: 'idx_kuis' } },
      { key: { id_user: 1 }, options: { name: 'idx_user' } },
      { key: { status: 1 }, options: { name: 'idx_status' } },
    ],
  },
  {
    name: 'quiz_answers',
    pk: 'id_jawaban',
    mapRow: (r) => ({
      id_jawaban: toInt(r.id_jawaban),
      id_percobaan: toInt(r.id_percobaan),
      id_soal: toInt(r.id_soal),
      jawaban: r.jawaban,
      is_benar: toBool(r.is_benar),
      poin: toDecimal(r.poin),
      created_at: toDate(r.created_at),
      updated_at: toDate(r.updated_at),
    }),
    indexes: [
      { key: { id_jawaban: 1 }, options: { unique: true, name: 'uniq_id_jawaban' } },
      { key: { id_percobaan: 1, id_soal: 1 }, options: { unique: true, name: 'uniq_attempt_question' } },
      { key: { id_percobaan: 1 }, options: { name: 'idx_percobaan' } },
      { key: { id_soal: 1 }, options: { name: 'idx_soal' } },
    ],
  },
  {
    name: 'notifications',
    pk: 'id_notifikasi',
    mapRow: (r) => ({
      id_notifikasi: toInt(r.id_notifikasi),
      id_user: toInt(r.id_user),
      judul: r.judul,
      pesan: r.pesan ?? null,
      tipe: r.tipe ?? 'pengumuman',
      terbaca: toBool(r.terbaca),
      created_at: toDate(r.created_at),
    }),
    indexes: [
      { key: { id_notifikasi: 1 }, options: { unique: true, name: 'uniq_id_notifikasi' } },
      { key: { id_user: 1 }, options: { name: 'idx_user' } },
      { key: { terbaca: 1 }, options: { name: 'idx_terbaca' } },
    ],
  },
  {
    name: 'password_reset_tokens',
    pk: 'id',
    mapRow: (r) => ({
      id: toInt(r.id),
      id_user: toInt(r.id_user),
      token_hash: r.token_hash,
      expires_at: toDate(r.expires_at),
      used: toBool(r.used),
      created_at: toDate(r.created_at),
    }),
    indexes: [
      { key: { id: 1 }, options: { unique: true, name: 'uniq_id' } },
      { key: { id_user: 1 }, options: { unique: true, name: 'uniq_user_token' } },
      { key: { token_hash: 1 }, options: { name: 'idx_token_hash' } },
      { key: { expires_at: 1 }, options: { name: 'idx_expires_at' } },
    ],
  },
];

// ============================================
// Verifikasi Integritas Relasi
// ============================================
function verifyRelations(docsByTable) {
  const userIds = new Set(docsByTable.users.map((u) => u.id_user));
  const categoryIds = new Set(docsByTable.categories.map((c) => c.id_kategori));
  const classIds = new Set(docsByTable.classes.map((c) => c.id_kelas));
  const questionIds = new Set(docsByTable.questions.map((q) => q.id_soal));
  const quizIds = new Set(docsByTable.quizzes.map((q) => q.id_kuis));
  const attemptIds = new Set(docsByTable.quiz_attempts.map((a) => a.id_percobaan));

  const issues = [];

  for (const c of docsByTable.classes) {
    if (!userIds.has(c.id_pengajar)) issues.push(`classes(${c.id_kelas}).id_pengajar=${c.id_pengajar} tidak ada di users`);
    if (c.id_kategori !== null && !categoryIds.has(c.id_kategori)) {
      issues.push(`classes(${c.id_kelas}).id_kategori=${c.id_kategori} tidak ada di categories`);
    }
  }
  for (const m of docsByTable.class_members) {
    if (!classIds.has(m.id_kelas)) issues.push(`class_members(${m.id_anggota}).id_kelas=${m.id_kelas} hilang`);
    if (!userIds.has(m.id_user)) issues.push(`class_members(${m.id_anggota}).id_user=${m.id_user} hilang`);
  }
  for (const q of docsByTable.questions) {
    if (!userIds.has(q.id_pengajar)) issues.push(`questions(${q.id_soal}).id_pengajar=${q.id_pengajar} hilang`);
  }
  for (const o of docsByTable.question_options) {
    if (!questionIds.has(o.id_soal)) issues.push(`question_options(${o.id_opsi}).id_soal=${o.id_soal} hilang`);
  }
  for (const qz of docsByTable.quizzes) {
    if (!classIds.has(qz.id_kelas)) issues.push(`quizzes(${qz.id_kuis}).id_kelas=${qz.id_kelas} hilang`);
  }
  for (const qq of docsByTable.quiz_questions) {
    if (!quizIds.has(qq.id_kuis)) issues.push(`quiz_questions(${qq.id_kuis_soal}).id_kuis=${qq.id_kuis} hilang`);
    if (!questionIds.has(qq.id_soal)) issues.push(`quiz_questions(${qq.id_kuis_soal}).id_soal=${qq.id_soal} hilang`);
  }
  for (const a of docsByTable.quiz_attempts) {
    if (!quizIds.has(a.id_kuis)) issues.push(`quiz_attempts(${a.id_percobaan}).id_kuis=${a.id_kuis} hilang`);
    if (!userIds.has(a.id_user)) issues.push(`quiz_attempts(${a.id_percobaan}).id_user=${a.id_user} hilang`);
  }
  for (const ans of docsByTable.quiz_answers) {
    if (!attemptIds.has(ans.id_percobaan)) issues.push(`quiz_answers(${ans.id_jawaban}).id_percobaan=${ans.id_percobaan} hilang`);
    if (!questionIds.has(ans.id_soal)) issues.push(`quiz_answers(${ans.id_jawaban}).id_soal=${ans.id_soal} hilang`);
  }
  for (const n of docsByTable.notifications) {
    if (!userIds.has(n.id_user)) issues.push(`notifications(${n.id_notifikasi}).id_user=${n.id_user} hilang`);
  }
  for (const t of docsByTable.password_reset_tokens) {
    if (!userIds.has(t.id_user)) issues.push(`password_reset_tokens(${t.id}).id_user=${t.id_user} hilang`);
  }

  return issues;
}

async function runMigration() {
  let mysqlConn;
  let mongoClient;

  console.log(`\n🚀 Memulai ${isDryRun ? 'DRY RUN ' : ''}Migrasi MySQL XAMPP -> MongoDB Atlas...\n`);

  try {
    // 1. Koneksi Read-Only ke MySQL XAMPP
    mysqlConn = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'teka_db',
      port: Number(process.env.DB_PORT || 3306),
    });
    console.log(`✅ Terhubung ke MySQL (${process.env.DB_NAME || 'teka_db'}) [mode baca-saja, data asli aman]`);

    // 2. Baca & transformasi seluruh tabel MySQL
    const mysqlDocs = {};
    const mysqlCounts = {};

    for (const cfg of TABLE_CONFIGS) {
      const [rows] = await mysqlConn.query(`SELECT * FROM \`${cfg.name}\` ORDER BY \`${cfg.pk}\` ASC`);
      mysqlCounts[cfg.name] = rows.length;
      mysqlDocs[cfg.name] = rows.map(cfg.mapRow);
      console.log(`   📥 Dibaca MySQL ${cfg.name}: ${rows.length} baris`);
    }

    const relationIssues = verifyRelations(mysqlDocs);
    if (relationIssues.length > 0) {
      console.warn('\n⚠️  Peringatan relasi di data sumber:');
      relationIssues.forEach((msg) => console.warn(`   - ${msg}`));
    } else {
      console.log('\n✅ Integritas seluruh 15 relasi foreign key valid.');
    }

    if (isDryRun) {
      console.log('\n🧪 DRY RUN selesai tanpa menulis ke MongoDB. Contoh dokumen:');
      console.log('   users[0]:', JSON.stringify({ ...mysqlDocs.users[0], password_hash: '***' }));
      console.log('   quizzes[0]:', JSON.stringify(mysqlDocs.quizzes[0]));
      return;
    }

    // 3. Validasi MONGODB_URI sebelum menulis
    const mongoUri = process.env.MONGODB_URI?.trim();
    if (!mongoUri || mongoUri.includes('<username>') || mongoUri.includes('<password>')) {
      throw new Error(
        'MONGODB_URI belum diisi dengan benar di Backend/.env. Isi MONGODB_URI dari MongoDB Atlas terlebih dahulu.'
      );
    }

    const dbName = process.env.MONGODB_DB_NAME?.trim() || 'teka_db';
    mongoClient = new MongoClient(mongoUri, { serverSelectionTimeoutMS: 15000 });
    await mongoClient.connect();
    const db = mongoClient.db(dbName);
    await db.command({ ping: 1 });
    console.log(`\n✅ Terhubung ke MongoDB Atlas (database: ${dbName})`);

    // 4. Buat Index & Upsert data secara idempoten (anti-duplikasi)
    console.log('\n📤 Menyalin data & membuat index ke MongoDB Atlas...');
    for (const cfg of TABLE_CONFIGS) {
      const col = db.collection(cfg.name);

      for (const idx of cfg.indexes) {
        await col.createIndex(idx.key, idx.options);
      }

      const docs = mysqlDocs[cfg.name];
      if (docs.length > 0) {
        const ops = docs.map((doc) => ({
          updateOne: {
            filter: { [cfg.pk]: doc[cfg.pk] },
            update: { $set: doc },
            upsert: true,
          },
        }));
        await col.bulkWrite(ops, { ordered: true });
      }

      // Sinkronkan counter auto-increment
      const maxId = docs.reduce((max, d) => Math.max(max, d[cfg.pk] || 0), 0);
      await db.collection('counters').updateOne(
        { _id: cfg.name },
        { $max: { seq: maxId } },
        { upsert: true }
      );
    }

    // 5. Verifikasi jumlah data & konsistensi ID
    console.log('\n🔍 Verifikasi hasil migrasi (MySQL vs MongoDB Atlas):');
    console.log('-------------------------------------------------------------');
    let allMatched = true;

    for (const cfg of TABLE_CONFIGS) {
      const mysqlTotal = mysqlCounts[cfg.name];
      const mongoCol = db.collection(cfg.name);
      const mongoTotal = await mongoCol.countDocuments();

      const mysqlIds = new Set(mysqlDocs[cfg.name].map((d) => d[cfg.pk]));
      const mongoDocs = await mongoCol.find({}, { projection: { [cfg.pk]: 1, _id: 0 } }).toArray();
      const missingIds = [...mysqlIds].filter((id) => !mongoDocs.some((m) => m[cfg.pk] === id));

      const statusOk = mysqlTotal === mongoTotal && missingIds.length === 0;
      if (!statusOk) allMatched = false;

      const label = statusOk ? '✅ COCOK' : '❌ TIDAK COCOK';
      console.log(
        `${label} | ${cfg.name.padEnd(22)} | MySQL: ${String(mysqlTotal).padStart(4)} | MongoDB: ${String(mongoTotal).padStart(4)}${missingIds.length ? ` | Missing IDs: ${missingIds.join(',')}` : ''}`
      );
    }
    console.log('-------------------------------------------------------------');

    if (!allMatched) {
      throw new Error('Verifikasi gagal: terdapat perbedaan jumlah dokumen antara MySQL dan MongoDB!');
    }

    console.log('\n🎉 MIGRASI & VERIFIKASI BERHASIL 100%! Tidak ada data hilang atau duplikat.');
    console.log('   Database MySQL XAMPP asli tetap utuh dan tidak diubah.');
  } finally {
    if (mysqlConn) await mysqlConn.end();
    if (mongoClient) await mongoClient.close();
  }
}

runMigration().catch((err) => {
  console.error('\n❌ Migrasi gagal:', err.message);
  process.exit(1);
});
