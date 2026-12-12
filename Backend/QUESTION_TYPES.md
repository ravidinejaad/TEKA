# Sistem Jenis Soal - Dokumentasi Lengkap

## 1. Pilihan Ganda (Single Choice)

**Database:**
```sql
jenis_soal = 'pilihan_ganda'
bisa_multiple_answer = FALSE
```

**Format Jawaban:**
- Single character: `"A"`, `"B"`, `"C"`, `"D"`

**Frontend:**
- User hanya bisa pilih 1 opsi
- Tombol toggles (klik ulang untuk unselect)

**Scoring:**
```
Benar: jawaban student == kunci_jawaban
Poin: weight × 1.0
```

**Contoh:**
```
Pertanyaan: Ibukota Indonesia adalah...
Opsi: A. Jakarta, B. Bandung, C. Surabaya, D. Medan
Kunci: A
Student Jawab: A ✓ (100% poin)
```

---

## 2. Pilihan Ganda Berganda (Multiple Choice)

**Database:**
```sql
jenis_soal = 'pilihan_ganda_multiple'
bisa_multiple_answer = TRUE
```

**Format Jawaban:**
- JSON array: `["A", "B", "D"]`

**Frontend:**
- User bisa pilih multiple opsi
- Checkbox style untuk each opsi
- Info banner: "Anda bisa memilih lebih dari 1"

**Scoring:**
```
Benar: semua pilihan student ada di kunci_jawaban
       (student tidak boleh pilih yang salah)
Poin: weight × 1.0 (atau partial credit 50% jika ada yang salah)
```

**Contoh:**
```
Pertanyaan: Negara ASEAN mana saja...?
Opsi: A. Indonesia, B. Thailand, C. Prancis, D. Myanmar
Kunci: ["A", "B", "D"]

Student Jawab 1: ["A", "B", "D"] ✓ (100% poin)
Student Jawab 2: ["A", "B"] ✓ (cukup, ada jawaban benar)
Student Jawab 3: ["A", "B", "C"] ✗ (ada yang salah - Prancis bukan ASEAN)
```

---

## 3. Essai (Essay)

**Database:**
```sql
jenis_soal = 'essai'
bika_multiple_answer = FALSE
```

**Format Jawaban:**
- Text panjang: `"Fotosintesis adalah proses..."`
- Minimal 10 karakter

**Frontend:**
- Textarea besar
- Character counter
- Placeholder: "Tulis jawaban essai Anda..."

**Scoring:**

### Option A: Auto-grading dengan Keyword Matching
```
Keyword dari kunci_jawaban diextract
Check jika student jawaban mention minimal 50% keywords
Poin: weight × 0.5 (50% karena auto-graded)
Flag untuk manual review by teacher
```

### Option B: Manual Grading by Teacher
```
Auto-graded = FALSE
Teacher lihat di dashboard essai questions
Grade manually: 0-100
Poin: weight × (grade / 100)
```

**Contoh:**
```
Pertanyaan: Jelaskan proses fotosintesis
Kunci: Fotosintesis adalah proses tumbuhan mengubah cahaya matahari 
       menjadi energi kimia menggunakan klorofil di daun...

Student Jawab: "Fotosintesis adalah proses yang dilakukan tumbuhan
               menggunakan cahaya dari matahari untuk membuat makanan
               dengan bantuan klorofil..."
               
Scoring: Keywords match ~60% → 0.5 poin (auto) → Flag untuk teacher review
```

---

## 4. Benar/Salah (True/False)

**Database:**
```sql
jenis_soal = 'benar_salah'
bisa_multiple_answer = FALSE
```

**Format Jawaban:**
- `"Benar"` atau `"Salah"`
- Juga accept: `"B"`, `"S"`, `"True"`, `"False"`, `"T"`, `"F"`

**Frontend:**
- 2 opsi saja: Benar, Salah
- Styled sama seperti pilihan ganda

**Scoring:**
```
Benar: jawaban == kunci (case-insensitive)
Poin: weight × 1.0
```

---

## 5. Isian Singkat (Short Answer)

**Database:**
```sql
jenis_soal = 'isian_singkat'
bisa_multiple_answer = FALSE
```

**Format Jawaban:**
- Short text: `"Jakarta"`
- Case-insensitive matching

**Frontend:**
- Input field (single line)
- Placeholder: "Ketik jawaban singkat Anda..."

**Scoring:**
```
Benar: jawaban == kunci (normalized - lowercase, trim, no special chars)
Poin: weight × 1.0
```

---

## Implementasi di Backend

### Save Answer
```javascript
// File: quizAttemptController.js
const { validateAnswer } = require('../utils/scoring');

// Validate before save
if (!validateAnswer(jawaban, question.jenis_soal)) {
  return res.status(400).json({ success: false, message: 'Format jawaban tidak valid' });
}

// Save with JSON format jika multiple choice
const answerToSave = question.jenis_soal === 'pilihan_ganda_multiple'
  ? JSON.stringify(parseAnswer(jawaban))
  : jawaban;

await query('INSERT/UPDATE quiz_answers ...', [answerToSave, ...]);
```

### Grade Quiz
```javascript
import { gradeQuizAttempts, checkAnswerCorrect, calculatePoints } from '../utils/scoring';

const gradingResult = gradeQuizAttempts(questions, attempts, {
  allowPartialCredit: true,
  essayManualGrading: true
});

// Update quiz_attempts dengan skor
// Flag essai untuk manual review
```

---

## Frontend - QuestionCard Component

Sudah updated untuk support:

1. **Display jenis soal** dengan badge
2. **Single choice** - radio button style
3. **Multiple choice** - checkbox style + info
4. **Essai** - textarea dengan character counter
5. **Benar/Salah & Isian** - existing behavior

```jsx
// Props tetap sama
<QuestionCard
  question={{
    id_soal: 1,
    pertanyaan: "...",
    jenis_soal: 'pilihan_ganda_multiple',
    bisa_multiple_answer: true,
    options: [...]
  }}
  selectedAnswer={...} // String atau JSON array
  onSelectAnswer={(answer) => {...}}
/>
```

---

## Migration Steps

1. **Run SQL migration:**
   ```bash
   mysql -u root -p teka_db < Backend/migrations/add_question_types.sql
   ```

2. **Existing data:** Automatic compatible
   - Old `'pilihan_ganda'` tetap work
   - Essai questions bisa dibuat baru

3. **Frontend:** Sudah updated, tinggal deploy

---

## Testing Checklist

- [ ] Pilihan ganda single - create, answer, grade
- [ ] Pilihan ganda multiple - create, answer (multiple + single), grade
- [ ] Essai - create, answer (text validation), teacher review
- [ ] Benar/Salah - answer, grade (edge case: B/S vs Benar/Salah)
- [ ] Isian singkat - create, answer, grade (normalize text)

---

## Notes

- **Essai auto-grading** baru 50% karena keyword matching tidak 100% akurat
- Teacher harus manual grade essai untuk score final
- Multiple answer validation: tidak boleh ada jawaban salah, cukup ada yang benar
- Text normalization: lowercase, trim, remove special chars
