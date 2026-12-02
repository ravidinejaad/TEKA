import XLSX from 'xlsx';

/**
 * Export quiz results to Excel
 */
export function exportQuizResultsToExcel(quizData, results) {
  try {
    // Prepare data for Excel
    const excelData = results.map((result, index) => ({
      'No': index + 1,
      'Nama': result.nama,
      'Email': result.email,
      'Waktu Mulai': new Date(result.waktu_mulai).toLocaleString('id-ID'),
      'Waktu Kirim': new Date(result.waktu_kirim).toLocaleString('id-ID'),
      'Skor': result.skor,
      'Jumlah Soal': result.total_questions,
      'Jawaban Benar': result.correct_answers,
      'Persentase': `${Math.round((result.correct_answers / result.total_questions) * 100)}%`
    }));

    // Create workbook
    const wb = XLSX.utils.book_new();
    
    // Create worksheet from data
    const ws = XLSX.utils.json_to_sheet(excelData);

    // Set column widths
    ws['!cols'] = [
      { wch: 5 },  // No
      { wch: 25 }, // Nama
      { wch: 30 }, // Email
      { wch: 20 }, // Waktu Mulai
      { wch: 20 }, // Waktu Kirim
      { wch: 10 }, // Skor
      { wch: 12 }, // Jumlah Soal
      { wch: 15 }, // Jawaban Benar
      { wch: 12 }, // Persentase
    ];

    // Add header info (quiz title, etc)
    XLSX.utils.sheet_add_aoa(ws, [
      [`Rekap Nilai Kuis: ${quizData.judul}`],
      [`Tanggal Export: ${new Date().toLocaleString('id-ID')}`],
      [`Total Peserta: ${results.length}`],
      [], // empty row
    ], { origin: 'A1' });

    // Adjust data start row
    const dataStartRow = 5;
    const dataSheet = XLSX.utils.json_to_sheet(excelData, { origin: `A${dataStartRow}` });
    
    // Merge header cells
    if (!ws['!merges']) ws['!merges'] = [];
    ws['!merges'].push({ s: { r: 0, c: 0 }, e: { r: 0, c: 8 } });
    ws['!merges'].push({ s: { r: 1, c: 0 }, e: { r: 1, c: 8 } });
    ws['!merges'].push({ s: { r: 2, c: 0 }, e: { r: 2, c: 8 } });

    // Copy data to main worksheet
    Object.keys(dataSheet).forEach(key => {
      if (key[0] !== '!') {
        ws[key] = dataSheet[key];
      }
    });

    // Add worksheet to workbook
    XLSX.utils.book_append_sheet(wb, ws, 'Hasil Kuis');

    // Generate buffer
    const excelBuffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    
    return excelBuffer;
  } catch (error) {
    console.error('Error exporting to Excel:', error);
    throw new Error('Gagal membuat file Excel');
  }
}

/**
 * Export class leaderboard to Excel
 */
export function exportLeaderboardToExcel(classData, leaderboard) {
  try {
    const excelData = leaderboard.map((entry) => ({
      'Peringkat': entry.ranking,
      'Nama': entry.nama,
      'Total Kuis': entry.total_quizzes,
      'Rata-rata Skor': entry.average_score,
      'Skor Tertinggi': entry.highest_score,
      'Jumlah Excellent (≥80)': entry.excellent_count
    }));

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(excelData);

    ws['!cols'] = [
      { wch: 10 }, // Peringkat
      { wch: 25 }, // Nama
      { wch: 12 }, // Total Kuis
      { wch: 15 }, // Rata-rata
      { wch: 15 }, // Tertinggi
      { wch: 20 }, // Excellent
    ];

    XLSX.utils.sheet_add_aoa(ws, [
      [`Leaderboard Kelas: ${classData.nama_kelas}`],
      [`Tanggal Export: ${new Date().toLocaleString('id-ID')}`],
      [],
    ], { origin: 'A1' });

    if (!ws['!merges']) ws['!merges'] = [];
    ws['!merges'].push({ s: { r: 0, c: 0 }, e: { r: 0, c: 5 } });
    ws['!merges'].push({ s: { r: 1, c: 0 }, e: { r: 1, c: 5 } });

    XLSX.utils.book_append_sheet(wb, ws, 'Leaderboard');

    return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  } catch (error) {
    console.error('Error exporting leaderboard to Excel:', error);
    throw new Error('Gagal membuat file Excel');
  }
}
