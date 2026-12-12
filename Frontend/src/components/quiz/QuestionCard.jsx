import React, { useMemo, useState } from 'react';
import classNames from 'classnames';
import { Flag, CheckCircle2 } from 'lucide-react';

export default function QuestionCard({
  question,
  selectedAnswer,
  onSelectAnswer,
  isFlagged = false,
  onToggleFlag,
  questionNumber = 1,
  totalQuestions = 1,
}) {
  const [essayText, setEssayText] = useState(selectedAnswer || '');

  if (!question) return null;

  // Check if question allows multiple answers
  const isMultipleChoice = question.jenis_soal === 'pilihan_ganda_multiple' || question.bisa_multiple_answer;
  const isEssay = question.jenis_soal === 'essai';
  const isShortAnswer = question.jenis_soal === 'isian_singkat';

  // Parse selected answers - could be array for multiple or single for single choice
  const selectedAnswers = useMemo(() => {
    if (!selectedAnswer) return [];
    if (Array.isArray(selectedAnswer)) return selectedAnswer;
    if (typeof selectedAnswer === 'string') {
      try {
        const parsed = JSON.parse(selectedAnswer);
        return Array.isArray(parsed) ? parsed : [selectedAnswer];
      } catch {
        return [selectedAnswer];
      }
    }
    return [];
  }, [selectedAnswer]);

  // Deduplicate options by label and text
  const options = useMemo(() => {
    let raw = question.options;

    // Fallback for True/False questions if options not provided
    if ((!raw || raw.length === 0) && question.jenis_soal === 'benar_salah') {
      raw = [
        { id_opsi: 1, label_opsi: 'A', teks_opsi: 'Benar', urutan: 1 },
        { id_opsi: 2, label_opsi: 'B', teks_opsi: 'Salah', urutan: 2 },
      ];
    }

    if (!Array.isArray(raw)) return [];

    const seen = new Set();
    return raw.filter((opt) => {
      const key = `${String(opt.label_opsi).trim().toUpperCase()}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [question.options, question.jenis_soal]);

  // Handle option click for single or multiple choice
  const handleOptionClick = (optionLabel) => {
    if (isMultipleChoice) {
      // Multiple choice - toggle the selection
      const newAnswers = selectedAnswers.includes(optionLabel)
        ? selectedAnswers.filter(a => a !== optionLabel)
        : [...selectedAnswers, optionLabel];
      
      // Send as JSON array string
      onSelectAnswer(JSON.stringify(newAnswers));
    } else {
      // Single choice - replace selection
      onSelectAnswer(optionLabel);
    }
  };

  // Handle essay text change
  const handleEssayChange = (text) => {
    setEssayText(text);
    onSelectAnswer(text);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 animate-fade-in">
      {/* Header Info */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-bold uppercase tracking-wider text-purple-700 bg-purple-50 px-3 py-1 rounded-full border border-purple-200">
            Soal {questionNumber} dari {totalQuestions}
          </span>
          
          {/* Jenis soal badge */}
          <span className="text-xs font-medium text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
            {question.jenis_soal === 'pilihan_ganda' && 'Pilihan Ganda'}
            {question.jenis_soal === 'pilihan_ganda_multiple' && 'Pilihan Ganda (Bisa Pilih Lebih Dari 1)'}
            {question.jenis_soal === 'essai' && 'Essai'}
            {question.jenis_soal === 'benar_salah' && 'Benar/Salah'}
            {question.jenis_soal === 'isian_singkat' && 'Isian Singkat'}
          </span>

          {question.bobot && (
            <span className="text-xs font-medium text-slate-500">
              Bobot: {question.bobot} poin
            </span>
          )}
        </div>

        {onToggleFlag && (
          <button
            type="button"
            onClick={onToggleFlag}
            className={classNames(
              'flex items-center gap-1.5 text-xs px-3.5 py-1.5 rounded-xl border transition-all shadow-sm shrink-0',
              isFlagged
                ? 'bg-amber-500 hover:bg-amber-600 text-white border-amber-500 font-bold'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300 font-medium'
            )}
          >
            <Flag
              className={classNames(
                'w-3.5 h-3.5',
                isFlagged ? 'fill-white text-white' : 'text-slate-500'
              )}
            />
            <span>{isFlagged ? 'Ditandai Ragu' : 'Tandai Ragu'}</span>
          </button>
        )}
      </div>

      {/* Question Text */}
      <div className="mb-8">
        <h2 className="text-lg sm:text-xl font-semibold text-slate-900 leading-relaxed">
          {question.pertanyaan}
        </h2>
      </div>

      {/* Answer Options - Pilihan Ganda atau Benar/Salah */}
      {(options.length > 0) && (
        <div className="space-y-3">
          {options.map((opt) => {
            const isSelected = selectedAnswers.includes(String(opt.label_opsi).trim().toUpperCase());

            return (
              <button
                key={opt.id_opsi || opt.label_opsi}
                type="button"
                onClick={() => handleOptionClick(opt.label_opsi)}
                className={classNames(
                  'w-full text-left p-4 rounded-xl border-2 transition-all duration-200 flex items-center justify-between group shadow-sm',
                  isSelected
                    ? 'border-purple-600 bg-purple-600 text-white shadow-purple-200'
                    : 'border-slate-200 bg-white hover:border-purple-300 hover:bg-purple-50/40 text-slate-800'
                )}
              >
                <div className="flex items-center gap-3.5">
                  <span
                    className={classNames(
                      'w-9 h-9 rounded-lg flex items-center justify-center font-bold text-sm shrink-0 transition-colors',
                      isSelected
                        ? 'bg-white text-purple-700 shadow-sm'
                        : 'bg-slate-100 text-slate-700 group-hover:bg-purple-100 group-hover:text-purple-700'
                    )}
                  >
                    {opt.label_opsi}
                  </span>
                  <span
                    className={classNames(
                      'text-sm leading-relaxed',
                      isSelected ? 'text-white font-semibold' : 'text-slate-800 font-medium'
                    )}
                  >
                    {opt.teks_opsi}
                  </span>
                </div>

                {isSelected && (
                  <CheckCircle2 className="w-5 h-5 text-white shrink-0 ml-3" />
                )}
              </button>
            );
          })}

          {/* Info untuk multiple choice */}
          {isMultipleChoice && (
            <p className="text-xs text-slate-500 italic mt-4 p-3 bg-blue-50 rounded-lg border border-blue-100">
              💡 Anda bisa memilih lebih dari satu jawaban untuk soal ini.
            </p>
          )}
        </div>
      )}

      {/* Essai Text Area */}
      {isEssay && (
        <div className="space-y-3">
          <textarea
            value={essayText}
            onChange={(e) => handleEssayChange(e.target.value)}
            placeholder="Tulis jawaban essai Anda di sini... (minimal 10 karakter)"
            rows={6}
            className="w-full rounded-xl border-2 border-slate-200 px-4 py-3.5 text-sm font-medium text-slate-800 focus:border-purple-600 focus:ring-2 focus:ring-purple-500/20 outline-none resize-none"
          />
          <div className="flex justify-between items-center">
            <p className="text-xs text-slate-400">
              * Jawaban essai akan dinilai oleh guru atau sistem otomatis
            </p>
            <span className={`text-xs font-medium ${essayText.length >= 10 ? 'text-emerald-600' : 'text-slate-400'}`}>
              {essayText.length} karakter
            </span>
          </div>
        </div>
      )}

      {/* Isian Singkat */}
      {isShortAnswer && (
        <div className="space-y-3">
          <input
            type="text"
            value={selectedAnswer || ''}
            onChange={(e) => onSelectAnswer(e.target.value)}
            placeholder="Ketik jawaban singkat Anda..."
            className="w-full rounded-xl border-2 border-slate-200 px-4 py-3.5 text-sm font-medium text-slate-800 focus:border-purple-600 focus:ring-2 focus:ring-purple-500/20 outline-none"
          />
          <p className="text-xs text-slate-400">
            * Isian singkat: pastikan ejaan jawaban Anda tepat dan sesuai.
          </p>
        </div>
      )}
    </div>
  );
}
