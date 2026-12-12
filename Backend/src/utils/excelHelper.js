import XLSX from 'xlsx';

/**
 * Generate Excel template for question import
 */
export function generateQuestionTemplate() {
  const headers = [
    'soal',
    'tipe',
    'opsi_a',
    'opsi_b',
    'opsi_c',
    'opsi_d',
    'opsi_e',
    'jawaban_benar',
    'pembahasan',
    'poin'
  ];

  const sampleData = [
    [
      'Siapa presiden pertama Indonesia?',
      'pilihan_ganda',
      'Ir. Soekarno',
      'Mohammad Hatta',
      'Soeharto',
      'B.J. Habibie',
      '',
      'A',
      'Ir. Soekarno adalah presiden pertama Republik Indonesia yang menjabat dari 1945-1967.',
      '10'
    ],
    [
      'Apa nama ibukota negara Indonesia?',
      'isian_singkat',
      '',
      '',
      '',
      '',
      '',
      'Jakarta',
      'Ibukota negara Indonesia adalah Jakarta (harus sama dengan kunci jawaban).',
      '20'
    ],
    [
      'Apakah Indonesia adalah negara kepulauan terbesar di dunia?',
      'benar_salah',
      'Benar',
      'Salah',
      '',
      '',
      '',
      'A',
      'Indonesia memiliki lebih dari 17.000 pulau, menjadikannya negara kepulauan terbesar di dunia.',
      '5'
    ]
  ];

  const worksheet = XLSX.utils.aoa_to_sheet([headers, ...sampleData]);
  
  // Set column widths
  worksheet['!cols'] = [
    { wch: 50 }, // soal
    { wch: 15 }, // tipe
    { wch: 30 }, // opsi_a
    { wch: 30 }, // opsi_b
    { wch: 30 }, // opsi_c
    { wch: 30 }, // opsi_d
    { wch: 30 }, // opsi_e
    { wch: 15 }, // jawaban_benar
    { wch: 50 }, // pembahasan
    { wch: 10 }  // poin
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Template Soal');

  // Add instructions sheet
  const instructions = [
    ['PANDUAN PENGGUNAAN TEMPLATE IMPORT SOAL'],
    [''],
    ['Kolom yang wajib diisi:'],
    ['1. soal - Teks pertanyaan (wajib)'],
    ['2. tipe - Jenis soal: pilihan_ganda, isian_singkat, atau benar_salah (wajib)'],
    ['3. poin - Poin soal (wajib, angka)'],
    [''],
    ['Kolom untuk pilihan ganda:'],
    ['- opsi_a sampai opsi_e: Isi minimal 2 opsi'],
    ['- jawaban_benar: Isi dengan huruf A, B, C, D, atau E'],
    [''],
    ['Kolom untuk benar/salah:'],
    ['- opsi_a: Benar'],
    ['- opsi_b: Salah'],
    ['- jawaban_benar: A (untuk Benar) atau B (untuk Salah)'],
    [''],
    ['Kolom untuk isian_singkat:'],
    ['- Kosongkan kolom opsi'],
    ['- jawaban_benar: Isi kunci jawaban singkat yang tepat (wajib, harus sesuai dengan jawaban siswa)'],
    ['- pembahasan: Isi dengan penjelasan jawaban (opsional)'],
    [''],
    ['Tips:'],
    ['- Jangan ubah nama kolom header'],
    ['- Hapus baris contoh sebelum mengisi soal sendiri'],
    ['- Simpan file dalam format .xlsx atau .csv'],
    ['- Maksimal 100 soal per file']
  ];

  const instructionSheet = XLSX.utils.aoa_to_sheet(instructions);
  instructionSheet['!cols'] = [{ wch: 70 }];
  XLSX.utils.book_append_sheet(workbook, instructionSheet, 'Panduan');

  return XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
}

/**
 * Parse Excel/CSV file to questions array
 * @param {Buffer} buffer - File buffer
 * @returns {Array} Array of question objects
 */
export function parseQuestionFile(buffer) {
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  
  // Convert to JSON
  const rawData = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

  if (rawData.length === 0) {
    throw new Error('File kosong atau tidak ada data');
  }

  if (rawData.length > 100) {
    throw new Error('Maksimal 100 soal per file');
  }

  // Validate and transform data
  const questions = rawData.map((row, index) => {
    const lineNumber = index + 2; // +2 karena ada header dan index mulai dari 0

    // Validate required fields
    if (!row.soal || !row.tipe || !row.poin) {
      throw new Error(`Baris ${lineNumber}: Kolom soal, tipe, dan poin wajib diisi`);
    }

    const tipe = row.tipe.toLowerCase().trim();
    if (!['pilihan_ganda', 'isian_singkat', 'benar_salah'].includes(tipe)) {
      throw new Error(`Baris ${lineNumber}: Tipe soal harus pilihan_ganda, isian_singkat, atau benar_salah`);
    }

    const poin = parseInt(row.poin);
    if (isNaN(poin) || poin < 1) {
      throw new Error(`Baris ${lineNumber}: Poin harus angka positif`);
    }

    const question = {
      soal: row.soal.trim(),
      jenis_soal: tipe,
      poin,
      pembahasan: row.pembahasan ? row.pembahasan.trim() : null
    };

    // Handle pilihan ganda
    if (tipe === 'pilihan_ganda') {
      const options = [];
      
      ['A', 'B', 'C', 'D', 'E'].forEach((label) => {
        const col = `opsi_${label.toLowerCase()}`;
        if (row[col] && row[col].toString().trim()) {
          options.push({
            label_opsi: label,
            teks_opsi: row[col].toString().trim()
          });
        }
      });

      if (options.length < 2) {
        throw new Error(`Baris ${lineNumber}: Pilihan ganda harus memiliki minimal 2 opsi`);
      }

      const jawaban = row.jawaban_benar ? row.jawaban_benar.toString().toUpperCase().trim() : '';
      if (!jawaban || !['A', 'B', 'C', 'D', 'E'].includes(jawaban)) {
        throw new Error(`Baris ${lineNumber}: Jawaban benar harus berupa huruf A, B, C, D, atau E`);
      }

      if (!options.find(opt => opt.label_opsi === jawaban)) {
        throw new Error(`Baris ${lineNumber}: Jawaban ${jawaban} tidak ada dalam opsi yang tersedia`);
      }

      question.options = options;
      question.jawaban_benar = jawaban;
    }

    // Handle benar/salah
    if (tipe === 'benar_salah') {
      question.options = [
        { label_opsi: 'A', teks_opsi: row.opsi_a || 'Benar' },
        { label_opsi: 'B', teks_opsi: row.opsi_b || 'Salah' }
      ];

      const jawaban = row.jawaban_benar ? row.jawaban_benar.toString().toUpperCase().trim() : '';
      if (!['A', 'B'].includes(jawaban)) {
        throw new Error(`Baris ${lineNumber}: Jawaban benar/salah harus A atau B`);
      }

      question.jawaban_benar = jawaban;
    }

    // Handle isian_singkat
    if (tipe === 'isian_singkat') {
      const jawaban = row.jawaban_benar ? row.jawaban_benar.toString().trim() : '';
      if (!jawaban) {
        throw new Error(`Baris ${lineNumber}: Kunci jawaban (jawaban_benar) wajib diisi untuk soal isian_singkat`);
      }
      question.options = [];
      question.jawaban_benar = jawaban;
    }

    return question;
  });

  return questions;
}

/**
 * Validate CSV format (alternative to Excel)
 */
export function parseCSV(csvString) {
  const lines = csvString.split('\n').filter(line => line.trim());
  
  if (lines.length < 2) {
    throw new Error('File CSV kosong atau tidak valid');
  }

  const headers = lines[0].split(',').map(h => h.trim());
  const expectedHeaders = ['soal', 'tipe', 'opsi_a', 'opsi_b', 'opsi_c', 'opsi_d', 'opsi_e', 'jawaban_benar', 'pembahasan', 'poin'];

  if (!expectedHeaders.every(h => headers.includes(h))) {
    throw new Error('Format CSV tidak sesuai template. Pastikan header lengkap.');
  }

  // Convert CSV to objects
  const data = [];
  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',');
    const row = {};
    headers.forEach((header, index) => {
      row[header] = values[index] ? values[index].trim() : '';
    });
    data.push(row);
  }

  // Create a simple workbook structure
  const buffer = XLSX.write(
    { SheetNames: ['Sheet1'], Sheets: { Sheet1: XLSX.utils.json_to_sheet(data) } },
    { type: 'buffer', bookType: 'xlsx' }
  );

  return parseQuestionFile(buffer);
}

export default {
  generateQuestionTemplate,
  parseQuestionFile,
  parseCSV
};
