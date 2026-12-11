import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { teacherAPI } from '../../utils/api';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Badge from '../../components/ui/Badge';
import { toast } from '../../components/ui/Toast';
import { 
  Plus, 
  Trash2, 
  Save, 
  ArrowLeft,
  Edit
} from 'lucide-react';
import CreateQuizPage from './CreateQuizPage';

// Reuse CreateQuizPage with edit mode
export default function EditQuizPage() {
  // This will be very similar to CreateQuizPage but loads existing data
  // For now, let's redirect to a simple message
  const navigate = useNavigate();
  const { id } = useParams();

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="text-center py-12">
        <h1 className="text-2xl font-bold text-slate-900 mb-4">
          Edit Quiz (Coming Soon)
        </h1>
        <p className="text-slate-600 mb-6">
          Fitur edit quiz sedang dalam pengembangan.
          <br />
          Untuk saat ini, silakan hapus quiz lalu buat ulang.
        </p>
        <Button
          variant="primary"
          onClick={() => navigate('/teacher/classes')}
        >
          Kembali ke Kelas
        </Button>
      </div>
    </div>
  );
}
