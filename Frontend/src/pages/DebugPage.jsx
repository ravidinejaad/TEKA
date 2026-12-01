import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { storage } from '../utils/storage';
import { STORAGE_KEYS } from '../utils/constants';
import { adminAPI } from '../utils/api';

export default function DebugPage() {
  const { user, token } = useAuth();
  const [decodedToken, setDecodedToken] = useState(null);
  const [testResult, setTestResult] = useState(null);

  useEffect(() => {
    // Decode JWT token
    const storedToken = storage.get(STORAGE_KEYS.TOKEN);
    if (storedToken) {
      try {
        const parts = storedToken.split('.');
        if (parts.length === 3) {
          const payload = JSON.parse(atob(parts[1]));
          setDecodedToken(payload);
        }
      } catch (e) {
        console.error('Failed to decode token:', e);
      }
    }
  }, []);

  const testAdminEndpoint = async () => {
    try {
      setTestResult('Testing...');
      const response = await adminAPI.getAllUsers();
      setTestResult(JSON.stringify(response, null, 2));
    } catch (error) {
      setTestResult(JSON.stringify(error, null, 2));
    }
  };

  return (
    <div className="p-8 space-y-6 max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold">Debug Authorization</h1>

      {/* User Info from Context */}
      <div className="bg-white p-6 rounded-lg shadow border">
        <h2 className="text-xl font-bold mb-4">User from Context</h2>
        <pre className="bg-gray-100 p-4 rounded overflow-auto">
          {JSON.stringify(user, null, 2)}
        </pre>
      </div>

      {/* Token Info */}
      <div className="bg-white p-6 rounded-lg shadow border">
        <h2 className="text-xl font-bold mb-4">Token from LocalStorage</h2>
        <div className="space-y-2">
          <p className="text-sm text-gray-600 break-all">
            {storage.get(STORAGE_KEYS.TOKEN) || 'No token found'}
          </p>
        </div>
      </div>

      {/* Decoded Token */}
      <div className="bg-white p-6 rounded-lg shadow border">
        <h2 className="text-xl font-bold mb-4">Decoded JWT Token</h2>
        <pre className="bg-gray-100 p-4 rounded overflow-auto">
          {decodedToken ? JSON.stringify(decodedToken, null, 2) : 'No token to decode'}
        </pre>
        <div className="mt-4 space-y-2">
          <p className="text-sm">
            <strong>Role:</strong> <span className={decodedToken?.role === 'admin' ? 'text-green-600 font-bold' : 'text-red-600'}>{decodedToken?.role || 'NOT FOUND'}</span>
          </p>
          <p className="text-sm">
            <strong>User ID:</strong> {decodedToken?.id_user}
          </p>
          <p className="text-sm">
            <strong>Email:</strong> {decodedToken?.email}
          </p>
          {decodedToken?.exp && (
            <p className="text-sm">
              <strong>Expires:</strong> {new Date(decodedToken.exp * 1000).toLocaleString()}
            </p>
          )}
        </div>
      </div>

      {/* Test Admin Endpoint */}
      <div className="bg-white p-6 rounded-lg shadow border">
        <h2 className="text-xl font-bold mb-4">Test Admin Endpoint</h2>
        <button
          onClick={testAdminEndpoint}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          Test GET /api/admin/users
        </button>
        {testResult && (
          <pre className="mt-4 bg-gray-100 p-4 rounded overflow-auto text-xs">
            {testResult}
          </pre>
        )}
      </div>

      {/* Instructions */}
      <div className="bg-yellow-50 p-6 rounded-lg border border-yellow-200">
        <h2 className="text-xl font-bold mb-4">What to Check:</h2>
        <ol className="list-decimal list-inside space-y-2 text-sm">
          <li>Role should be exactly <code className="bg-yellow-100 px-2 py-1 rounded">admin</code> (lowercase)</li>
          <li>Token should not be expired</li>
          <li>User object should have role field</li>
          <li>Test button should return user list (not 403 error)</li>
        </ol>
      </div>
    </div>
  );
}
