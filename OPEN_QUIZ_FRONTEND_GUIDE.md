# Open Quiz Feature - Frontend Implementation Guide

## Overview
Panduan lengkap untuk mengimplementasikan fitur Open Quiz di Frontend yang memungkinkan student melihat dan mengerjakan quiz yang masih terbuka.

## Component Architecture

```
App
└── DashboardStudent
    ├── OpenQuizList (NEW)
    │   ├── QuizCard
    │   │   ├── QuizHeader
    │   │   ├── QuizInfo
    │   │   └── QuizAction
    │   └── Pagination
    └── OtherComponents
```

## Implementation Steps

### Step 1: Create API Utilities

**File:** `src/utils/api.js`

```javascript
// Add to existing api.js

/**
 * Get list of open quizzes (published and not ended)
 * @param {Object} options - Query options
 * @param {number} options.page - Page number (default: 1)
 * @param {number} options.limit - Items per page (default: 10)
 * @param {string} options.search - Search keyword
 * @returns {Promise<Object>} Response data
 */
export async function getOpenQuizzes(options = {}) {
  const { page = 1, limit = 10, search = '' } = options;
  
  const params = new URLSearchParams();
  params.append('page', page);
  params.append('limit', limit);
  if (search) params.append('search', search);

  try {
    const response = await fetch(`${API_BASE_URL}/api/quizzes/open?${params}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching open quizzes:', error);
    throw error;
  }
}

/**
 * Get quiz detail
 * @param {number} quizId - Quiz ID
 * @returns {Promise<Object>} Quiz detail
 */
export async function getQuizDetail(quizId) {
  try {
    const response = await fetch(`${API_BASE_URL}/api/quizzes/${quizId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching quiz detail:', error);
    throw error;
  }
}
```

### Step 2: Create Open Quiz Card Component

**File:** `src/components/OpenQuizCard.jsx`

```javascript
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './OpenQuizCard.scss';

export default function OpenQuizCard({ quiz, onRetry }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const handleStartQuiz = async () => {
    setLoading(true);
    try {
      navigate(`/quiz/${quiz.id_kuis}`);
    } catch (error) {
      console.error('Error starting quiz:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusClass = () => {
    if (!quiz.bisa_dikerjakan) return 'not-available';
    if (quiz.sisa_waktu < 60) return 'ending-soon';
    return 'available';
  };

  const formatTime = (minutes) => {
    if (minutes < 0) return 'Waktu habis';
    if (minutes < 60) return `${minutes} menit`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}j ${mins}m`;
  };

  const getButtonText = () => {
    if (!quiz.bisa_dikerjakan) {
      if (quiz.status_kuis === 'ditutup') return 'Kuis Ditutup';
      if (quiz.sudah_dikerjakan > 0 && !quiz.bisa_coba_ulang) {
        return 'Sudah Dikerjakan';
      }
    }
    return quiz.sudah_dikerjakan > 0 ? 'Kerjakan Ulang' : 'Mulai Kuis';
  };

  return (
    <div className={`quiz-card ${getStatusClass()}`}>
      <div className="quiz-card__header">
        <div className="quiz-card__title">
          <h3>{quiz.judul}</h3>
          <span className={`status-badge ${quiz.status_kuis}`}>
            {quiz.status_kuis === 'terbuka' ? '✓ Terbuka' : '✗ Ditutup'}
          </span>
        </div>
      </div>

      <div className="quiz-card__description">
        <p>{quiz.deskripsi}</p>
      </div>

      <div className="quiz-card__class-info">
        <span className="class-name">📚 {quiz.nama_kelas}</span>
      </div>

      <div className="quiz-card__details">
        <div className="detail-item">
          <label>Durasi</label>
          <span>{quiz.durasi_menit} menit</span>
        </div>
        <div className="detail-item">
          <label>Total Soal</label>
          <span>{quiz.total_soal} soal</span>
        </div>
        <div className="detail-item">
          <label>Kesempatan</label>
          <span>{quiz.sudah_dikerjakan} kali</span>
        </div>
        <div className="detail-item">
          <label>Waktu Tersisa</label>
          <span className={quiz.sisa_waktu < 60 ? 'warning' : ''}>
            {formatTime(quiz.sisa_waktu)}
          </span>
        </div>
      </div>

      {quiz.sudah_dikerjakan > 0 && (
        <div className="quiz-card__score">
          <div className="score-item">
            <label>Skor Terakhir</label>
            <span className="score-value">
              {quiz.skor_terakhir?.toFixed(2) || '-'} / 100
            </span>
          </div>
        </div>
      )}

      <div className="quiz-card__features">
        {quiz.bisa_coba_ulang && (
          <span className="feature-badge">🔄 Bisa Retry</span>
        )}
        {quiz.tampilkan_jawaban && (
          <span className="feature-badge">✏️ Lihat Jawaban</span>
        )}
        {quiz.tampilkan_pembahasan && (
          <span className="feature-badge">📖 Ada Pembahasan</span>
        )}
        {quiz.memerlukan_kode && (
          <span className="feature-badge warning">🔐 Butuh Kode</span>
        )}
      </div>

      <button
        className={`quiz-card__button ${quiz.bisa_dikerjakan ? 'active' : 'disabled'}`}
        onClick={handleStartQuiz}
        disabled={!quiz.bisa_dikerjakan || loading}
      >
        {loading ? '⏳ Memproses...' : getButtonText()}
      </button>

      {!quiz.bisa_dikerjakan && quiz.status_kuis === 'terbuka' && (
        <div className="quiz-card__notice">
          Anda sudah mengerjakan kuis ini dan tidak bisa retry
        </div>
      )}
    </div>
  );
}
```

### Step 3: Create Open Quiz List Component

**File:** `src/components/OpenQuizList.jsx`

```javascript
import React, { useState, useEffect } from 'react';
import { getOpenQuizzes } from '../utils/api';
import OpenQuizCard from './OpenQuizCard';
import './OpenQuizList.scss';

export default function OpenQuizList() {
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 500);

    return () => clearTimeout(timer);
  }, [search]);

  // Fetch quizzes
  useEffect(() => {
    const fetchQuizzes = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await getOpenQuizzes({
          page,
          limit: 10,
          search: debouncedSearch
        });

        if (response.success) {
          setQuizzes(response.data.quizzes);
          setPagination(response.data.pagination);
        } else {
          setError(response.message || 'Gagal mengambil data kuis');
        }
      } catch (err) {
        setError('Terjadi kesalahan saat mengambil data kuis');
        console.error('Error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchQuizzes();
  }, [page, debouncedSearch]);

  const handleSearchChange = (e) => {
    setSearch(e.target.value);
  };

  const handlePrevPage = () => {
    if (pagination.current_page > 1) {
      setPage(pagination.current_page - 1);
    }
  };

  const handleNextPage = () => {
    if (pagination.current_page < pagination.total_pages) {
      setPage(pagination.current_page + 1);
    }
  };

  if (error) {
    return (
      <div className="open-quiz-list open-quiz-list--error">
        <div className="error-message">
          <h3>⚠️ {error}</h3>
          <p>Silakan coba kembali atau hubungi administrator</p>
        </div>
      </div>
    );
  }

  return (
    <div className="open-quiz-list">
      <div className="open-quiz-list__header">
        <h2>Kuis Tersedia</h2>
        <p className="subtitle">Daftar kuis yang dapat Anda kerjakan</p>
      </div>

      <div className="open-quiz-list__search">
        <input
          type="text"
          placeholder="Cari kuis berdasarkan judul..."
          value={search}
          onChange={handleSearchChange}
          className="search-input"
        />
        {search && (
          <button 
            className="clear-button" 
            onClick={() => setSearch('')}
          >
            ✕
          </button>
        )}
      </div>

      {loading && <div className="loading-state">⏳ Memuat kuis...</div>}

      {!loading && quizzes.length === 0 && (
        <div className="empty-state">
          <div className="empty-icon">📋</div>
          <h3>Tidak ada kuis yang tersedia</h3>
          <p>
            {search
              ? 'Tidak ada kuis yang cocok dengan pencarian Anda'
              : 'Semua kuis belum dibuka atau sudah ditutup'}
          </p>
        </div>
      )}

      {!loading && quizzes.length > 0 && (
        <>
          <div className="open-quiz-list__content">
            {quizzes.map(quiz => (
              <OpenQuizCard key={quiz.id_kuis} quiz={quiz} />
            ))}
          </div>

          {pagination.total_pages > 1 && (
            <div className="pagination">
              <button
                className="pagination__button"
                onClick={handlePrevPage}
                disabled={pagination.current_page === 1}
              >
                ← Sebelumnya
              </button>

              <div className="pagination__info">
                Halaman {pagination.current_page} dari {pagination.total_pages}
                {' '}
                ({pagination.total} kuis)
              </div>

              <button
                className="pagination__button"
                onClick={handleNextPage}
                disabled={pagination.current_page === pagination.total_pages}
              >
                Berikutnya →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
```

### Step 4: Create Styling

**File:** `src/components/OpenQuizList.scss`

```scss
.open-quiz-list {
  padding: 2rem;
  max-width: 1200px;
  margin: 0 auto;

  &__header {
    margin-bottom: 2rem;

    h2 {
      font-size: 1.75rem;
      color: #1a1a1a;
      margin-bottom: 0.5rem;
    }

    .subtitle {
      color: #666;
      font-size: 1rem;
    }
  }

  &__search {
    position: relative;
    margin-bottom: 2rem;

    .search-input {
      width: 100%;
      padding: 0.75rem 1rem 0.75rem 2.5rem;
      border: 2px solid #e0e0e0;
      border-radius: 8px;
      font-size: 1rem;
      transition: border-color 0.3s;

      &:focus {
        outline: none;
        border-color: #4285f4;
      }

      &::before {
        content: '🔍';
        position: absolute;
        left: 0.75rem;
      }
    }

    .clear-button {
      position: absolute;
      right: 0.75rem;
      top: 50%;
      transform: translateY(-50%);
      background: none;
      border: none;
      font-size: 1.2rem;
      cursor: pointer;
      color: #666;

      &:hover {
        color: #1a1a1a;
      }
    }
  }

  &__content {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
    gap: 1.5rem;
    margin-bottom: 2rem;
  }

  &--error {
    .error-message {
      text-align: center;
      padding: 2rem;
      background: #fff3cd;
      border-radius: 8px;
      border-left: 4px solid #ffc107;

      h3 {
        color: #856404;
        margin-bottom: 0.5rem;
      }

      p {
        color: #856404;
      }
    }
  }

  .loading-state {
    text-align: center;
    padding: 3rem;
    font-size: 1.1rem;
    color: #666;
  }

  .empty-state {
    text-align: center;
    padding: 3rem;
    background: #f5f5f5;
    border-radius: 8px;

    .empty-icon {
      font-size: 3rem;
      margin-bottom: 1rem;
    }

    h3 {
      color: #1a1a1a;
      margin-bottom: 0.5rem;
    }

    p {
      color: #666;
    }
  }
}

.quiz-card {
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  overflow: hidden;
  transition: all 0.3s ease;
  display: flex;
  flex-direction: column;

  &.available {
    border-left: 4px solid #4caf50;

    &:hover {
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
      transform: translateY(-2px);
    }
  }

  &.ending-soon {
    border-left: 4px solid #ff9800;
  }

  &.not-available {
    border-left: 4px solid #9e9e9e;
    opacity: 0.7;
  }

  &__header {
    padding: 1.5rem;
    border-bottom: 1px solid #eee;

    .quiz-card__title {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 1rem;

      h3 {
        margin: 0;
        font-size: 1.1rem;
        color: #1a1a1a;
        flex: 1;
      }

      .status-badge {
        padding: 0.25rem 0.75rem;
        border-radius: 20px;
        font-size: 0.75rem;
        font-weight: 600;
        white-space: nowrap;

        &.terbuka {
          background: #d4edda;
          color: #155724;
        }

        &.ditutup {
          background: #f8d7da;
          color: #721c24;
        }
      }
    }
  }

  &__description {
    padding: 0 1.5rem;
    padding-top: 1rem;

    p {
      margin: 0;
      color: #666;
      font-size: 0.9rem;
      line-height: 1.4;
    }
  }

  &__class-info {
    padding: 0.5rem 1.5rem;

    .class-name {
      font-size: 0.85rem;
      color: #0066cc;
      font-weight: 500;
    }
  }

  &__details {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1rem;
    padding: 1rem 1.5rem;
    background: #f9f9f9;
    border-top: 1px solid #eee;

    .detail-item {
      display: flex;
      flex-direction: column;

      label {
        font-size: 0.75rem;
        color: #999;
        text-transform: uppercase;
        font-weight: 600;
        margin-bottom: 0.25rem;
      }

      span {
        font-size: 0.95rem;
        color: #1a1a1a;
        font-weight: 500;

        &.warning {
          color: #ff9800;
        }
      }
    }
  }

  &__score {
    padding: 1rem 1.5rem;
    background: #e8f5e9;
    border-top: 1px solid #c8e6c9;

    .score-item {
      display: flex;
      justify-content: space-between;
      align-items: center;

      label {
        font-size: 0.85rem;
        color: #2e7d32;
        font-weight: 500;
      }

      .score-value {
        font-size: 1.1rem;
        font-weight: 600;
        color: #1b5e20;
      }
    }
  }

  &__features {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    padding: 1rem 1.5rem;

    .feature-badge {
      padding: 0.35rem 0.75rem;
      border-radius: 12px;
      font-size: 0.75rem;
      background: #e3f2fd;
      color: #1565c0;

      &.warning {
        background: #fff3e0;
        color: #e65100;
      }
    }
  }

  &__button {
    padding: 0.75rem 1.5rem;
    margin: 1rem 1.5rem 1.5rem;
    border: none;
    border-radius: 6px;
    font-size: 0.95rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.3s;
    flex-grow: 1;

    &.active {
      background: #4285f4;
      color: white;

      &:hover:not(:disabled) {
        background: #3367d6;
        box-shadow: 0 2px 8px rgba(66, 133, 244, 0.3);
      }

      &:active:not(:disabled) {
        transform: scale(0.98);
      }
    }

    &.disabled {
      background: #e0e0e0;
      color: #999;
      cursor: not-allowed;
    }
  }

  &__notice {
    padding: 0.75rem 1.5rem;
    margin: 0 1.5rem 1.5rem;
    background: #fff3cd;
    border: 1px solid #ffeaa7;
    border-radius: 4px;
    color: #856404;
    font-size: 0.85rem;
  }
}

.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 2rem;
  padding: 2rem;
  background: #f5f5f5;
  border-radius: 8px;

  &__button {
    padding: 0.5rem 1rem;
    border: 2px solid #4285f4;
    background: white;
    color: #4285f4;
    border-radius: 4px;
    cursor: pointer;
    font-weight: 600;
    transition: all 0.3s;

    &:hover:not(:disabled) {
      background: #4285f4;
      color: white;
    }

    &:disabled {
      border-color: #ccc;
      color: #999;
      cursor: not-allowed;
    }
  }

  &__info {
    color: #666;
    font-weight: 500;
  }
}
```

### Step 5: Integrate into Dashboard

**File:** `src/pages/StudentDashboard.jsx`

```javascript
import React, { useState } from 'react';
import OpenQuizList from '../components/OpenQuizList';
import './StudentDashboard.scss';

export default function StudentDashboard() {
  const [activeTab, setActiveTab] = useState('open');

  return (
    <div className="student-dashboard">
      <div className="dashboard-header">
        <h1>Dashboard Siswa</h1>
      </div>

      <div className="dashboard-tabs">
        <button 
          className={`tab ${activeTab === 'open' ? 'active' : ''}`}
          onClick={() => setActiveTab('open')}
        >
          📋 Kuis Terbuka
        </button>
        {/* Add more tabs as needed */}
      </div>

      <div className="dashboard-content">
        {activeTab === 'open' && <OpenQuizList />}
        {/* Add more tab contents */}
      </div>
    </div>
  );
}
```

## Usage in Frontend

### 1. Display Open Quiz List
Add `<OpenQuizList />` component di halaman dashboard student

### 2. Search Functionality
Built-in dengan debouncing untuk performance

### 3. Pagination
Automatic pagination handling dengan limit 10 per page

### 4. Status Indicators
- ✓ Terbuka: Green badge
- ✗ Ditutup: Red badge
- 🔄 Bisa Retry: Blue badge
- 🔐 Butuh Kode: Orange badge

## Error Handling

```javascript
// API error handling
try {
  const response = await getOpenQuizzes(options);
  if (response.success) {
    // Handle success
  } else {
    // Handle API error
    console.error(response.message);
  }
} catch (error) {
  // Handle network error
  console.error('Network error:', error);
}
```

## Performance Tips

1. **Search Debouncing**: 500ms delay untuk reduce API calls
2. **Pagination**: Load 10 items per page
3. **Lazy Loading**: Consider loading quiz details on demand
4. **Caching**: Cache quiz list dengan timestamp

## Responsive Design

- Desktop: 3-4 columns grid
- Tablet: 2 columns grid
- Mobile: 1 column stack

```scss
@media (max-width: 768px) {
  .open-quiz-list__content {
    grid-template-columns: 1fr;
  }
}
```

## Testing Checklist

- [ ] Quiz list displays correctly
- [ ] Search filters work
- [ ] Pagination works
- [ ] Can click to start quiz
- [ ] Status indicators correct
- [ ] Mobile responsive
- [ ] Error states handled
