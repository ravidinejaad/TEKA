import React, { useState } from 'react';
import { teacherAPI } from '../../utils/api';
import Button from '../../components/ui/Button';

export default function TestAPIPage() {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const testGetClasses = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await teacherAPI.getClasses();
      console.log('Raw API Response:', response);
      setResult(response);
    } catch (err) {
      console.error('API Error:', err);
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Test Teacher API</h1>
      
      <div className="space-y-4">
        <Button onClick={testGetClasses} disabled={loading}>
          {loading ? 'Loading...' : 'Test Get Classes'}
        </Button>

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded">
            <h3 className="font-bold text-red-900 mb-2">Error:</h3>
            <pre className="text-sm text-red-800 overflow-auto">
              {JSON.stringify(error, null, 2)}
            </pre>
          </div>
        )}

        {result && (
          <div className="p-4 bg-green-50 border border-green-200 rounded">
            <h3 className="font-bold text-green-900 mb-2">Success Response:</h3>
            <pre className="text-sm text-green-800 overflow-auto max-h-96">
              {JSON.stringify(result, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
