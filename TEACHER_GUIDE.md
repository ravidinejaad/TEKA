# Teacher Guide: Creating Essay & Multiple-Answer Questions

## 🎯 Quick Start

Your Teka question builder now supports **5 question types**:

1. ✅ **Pilihan Ganda** (Single choice)
2. ✅ **Pilihan Ganda Berganda** (Multiple correct answers) - NEW
3. ✅ **Essai** (Essay with keyword grading) - NEW
4. ✅ **Benar/Salah** (True/False)
5. ✅ **Isian Singkat** (Short answer)

---

## 📝 Creating an Essay Question

### When to Use Essay:
- Require explanations, reasoning, or creativity
- Want keyword-based auto-grading + manual review
- Assessment of deeper understanding

### How to Create:

1. **Click "Tambah Soal Baru"** button
2. **Select "Essai"** from "Jenis Soal" dropdown
3. **Write your question** in the "Pertanyaan" field
   - Example: "Jelaskan proses fotosintesis dan peran klorofil"
4. **Enter keywords** in "Kunci Jawaban" field
   - Separate keywords with commas
   - Example: `fotosintesis, cahaya, klorofil, air`
   - Tip: Use 3-5 key concepts
5. **Add discussion** (optional) in "Pembahasan" field
6. **Click "Simpan"**

### Example Essay Question:

```
Pertanyaan:
"Jelaskan bagaimana mitosis berbeda dari meiosis"

Kunci Jawaban:
"mitosis, dua sel identik, kromosom, meiosis, empat sel, haploid"

Pembahasan:
"Mitosis menghasilkan dua sel identik dengan kromosom yang sama.
Meiosis menghasilkan empat sel haploid dengan setengah kromosom."
```

### How Grading Works:
- **Student writes answer** → System checks if essay contains your keywords
- **Auto-grade 50%** → If keywords found = 50% score
- **Manual grade 50%** → You review and score the other 50% based on:
  - Quality of explanation
  - Accuracy of reasoning
  - Completeness of answer

### Tips for Essay Questions:
- ✅ Use 3-5 essential keywords
- ✅ Encourage complete explanations with minimum length requirement
- ✅ Have marking rubric ready for 50% manual scoring
- ✅ Review student answers for common misconceptions

---

## ✅ Creating a Multiple-Answer Question

### When to Use Multiple-Answer:
- Multiple correct options apply
- Want stricter grading (all correct answers required)
- Avoid partial credit scenarios

### How to Create:

1. **Click "Tambah Soal Baru"** button
2. **Select "Pilihan Ganda Berganda (Multiple Answer)"** from dropdown
3. **Write your question** in "Pertanyaan" field
   - Example: "Metode reproduksi aseksual meliputi..."
4. **Enter ALL options** in "Pilihan Jawaban" section
   - Option A, B, C, D... (as many as needed)
   - Example:
     - A: Mitosis
     - B: Meiosis
     - C: Budding
     - D: Binary fission
5. **Enter correct answer codes** in "Kunci Jawaban" field
   - Use JSON format: `["A","C","D"]`
   - **IMPORTANT: Minimum 2 correct answers required**
6. **Add discussion** (optional)
7. **Click "Simpan"**

### Example Multiple-Answer Question:

```
Pertanyaan:
"Metode reproduksi aseksual pada organisme unisel meliputi..."

Options:
A: Mitosis
B: Meiosis
C: Pembelahan biner (Binary fission)
D: Budding (Tunas)
E: Konjugasi

Kunci Jawaban: ["A","C","D"]
(Correct answers: Mitosis, Binary fission, Budding)
```

### How Student Answers Work:
1. **Student sees question with checkboxes** (not radio buttons)
2. **Student selects answers**: Can choose A, C, D (or any combination)
3. **Grading logic**:
   - ✅ Selects A, C, D = **100% Score**
   - ❌ Selects A, C = **0% Score** (missed D)
   - ❌ Selects A, B, C, D = **0% Score** (included B which is wrong)
   - ❌ Selects only A = **0% Score** (missed C and D)

**Key Rule**: ALL selected answers must be in the correct list AND cannot select any wrong answers.

### Format Rules:
- Format: `["A","B","D"]` (JSON array)
- Each answer is a single UPPERCASE letter
- Minimum 2 answers required
- No duplicates

### Tips for Multiple-Answer Questions:
- ✅ Use only when multiple answers genuinely apply
- ✅ Make distractors plausible
- ✅ Have at least 2 but not more than 4-5 correct answers
- ✅ Clearly explain in question why multiple answers are correct
- ✅ Use in summative assessments (strict grading helps learning)

---

## 📊 Viewing Your Questions

### In Question Bank:
- Color-coded badges show question type
- Filter by type using the dropdown
- Preview keywords for essays
- Preview answer codes for multiple-answer

### Statistics:
- See how many students took each question
- Performance data for each type
- Identify challenging questions

---

## 🔍 Comparison Table

| Feature | Single Choice | Multiple-Answer | Essay | True/False | Short Answer |
|---------|--------------|-----------------|-------|-----------|--------------|
| Answer Type | Single A-Z | JSON Array | Keywords | Benar/Salah | Text |
| Scoring | Auto 100% | Auto 100% or 0% | 50% Auto + 50% Manual | Auto 100% | Auto 100% |
| Use Case | Knowledge recall | Multiple concepts apply | Deep understanding | Quick recall | Definition/brief |
| Time to Grade | Instant | Instant | Manual review | Instant | Manual review |
| Fairness | Good | Strict (AND logic) | Flexible | Fair | Fair |

---

## ⚠️ Common Mistakes to Avoid

### Essay Questions:
- ❌ Using single words as keywords (use phrases)
- ❌ Not including enough keywords (minimum 3-5 recommended)
- ❌ Assuming students will include keywords naturally
- ✅ **Instead**: Choose essential concepts, explain scoring to students

### Multiple-Answer Questions:
- ❌ Using `["A"]` (need minimum 2)
- ❌ Using wrong format: `A,B,D` instead of `["A","B","D"]`
- ❌ Mixing uppercase and lowercase: `["A","b","D"]`
- ✅ **Instead**: Use JSON array, test format before saving

---

## 💡 Best Practices

### For Maximum Effectiveness:

1. **Mix Question Types**
   - Use single choice for quick checks
   - Use essay for deep learning
   - Use multiple-answer to teach nuance

2. **Essay Question Tips**
   - Tell students: "Include keywords: X, Y, Z" in instructions
   - Set word minimum (usually 50-100 words)
   - Have rubric: Content (50%) + Keywords (50%)

3. **Multiple-Answer Tips**
   - In instructions, clearly state: "Select ALL that apply"
   - Create scenarios where multiple answers are genuinely correct
   - Use for concept application questions

4. **Quality Standards**
   - Review all questions before assigning to class
   - Check keyword selections in essays
   - Verify JSON formatting for multiple-answer

---

## 🆘 Troubleshooting

### "Format jawaban harus array JSON"
**Problem**: Answer format is incorrect
**Solution**: Use `["A","B","D"]` not `A,B,D` or `A, B, D`

### "Minimal 2 jawaban benar untuk pilihan ganda berganda"
**Problem**: Only 1 correct answer specified
**Solution**: Multiple-answer requires minimum 2 correct answers

### "Kunci jawaban essai minimal 5 karakter"
**Problem**: Keywords too short
**Solution**: Make sure your comma-separated keywords total at least 5 characters

### Question showing wrong type badge
**Problem**: Type not saved correctly
**Solution**: Refresh page and check question type in filter

---

## 📚 Examples Repository

### Good Essay Question:
```
Q: "Bagaimana energi matahari diubah menjadi energi kimia?"
Keywords: "energi matahari, klorofil, ATP, fotosintesis, reaksi terang"
```

### Good Multiple-Answer Question:
```
Q: "Komponen dari fotosintesis meliputi..."
Options:
A: Cahaya matahari ✓
B: Mitokondria ✗
C: Klorofil ✓
D: H₂O ✓
E: CO₂ ✓

Answer: ["A","C","D","E"]
```

---

## 📞 Need Help?

- Check question filters - search your questions by type
- Review student responses - see what keywords they included
- Ask for feedback - create clear grading rubrics
- Test before assigning - try answering your own questions

---

**Happy teaching! 🎓**

