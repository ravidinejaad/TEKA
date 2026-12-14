import { useState, useEffect, useRef, useCallback } from 'react';
import { classAPI } from '../utils/api';

function extractMembers(response) {
  let list = [];
  if (Array.isArray(response)) {
    list = response;
  } else if (Array.isArray(response?.data?.members)) {
    list = response.data.members;
  } else if (Array.isArray(response?.members)) {
    list = response.members;
  } else if (Array.isArray(response?.data)) {
    list = response.data;
  }

  const total =
    response?.data?.pagination?.total ??
    response?.pagination?.total ??
    list.length;

  return { list, total: Number(total) || list.length };
}

function getMemberKey(member) {
  return String(member?.id_user ?? member?.id_anggota ?? '');
}

/**
 * Monitors class members with visibility-aware polling and detects newly joined students.
 */
export function useClassMembersMonitor(
  classId,
  { intervalMs = 5000, enabled = true, onNewMembers } = {}
) {
  const [members, setMembers] = useState([]);
  const [totalMembers, setTotalMembers] = useState(0);
  const [loading, setLoading] = useState(Boolean(classId));
  const [refreshing, setRefreshing] = useState(false);
  const [lastCheckedAt, setLastCheckedAt] = useState(null);
  const [newMemberIds, setNewMemberIds] = useState([]);
  const [error, setError] = useState(null);

  const knownIdsRef = useRef(null);
  const onNewMembersRef = useRef(onNewMembers);
  const clearTimersRef = useRef([]);

  useEffect(() => {
    onNewMembersRef.current = onNewMembers;
  }, [onNewMembers]);

  // Reset tracking when classId changes
  useEffect(() => {
    knownIdsRef.current = null;
    setMembers([]);
    setTotalMembers(0);
    setNewMemberIds([]);
    setError(null);
    setLoading(Boolean(classId && enabled));
  }, [classId, enabled]);

  const fetchMembers = useCallback(
    async ({ silent = false } = {}) => {
      if (!classId || !enabled) return;

      try {
        if (silent) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }
        setError(null);

        const response = await classAPI.getMembers(classId, { limit: 100 });
        const { list, total } = extractMembers(response);

        const nextKeys = new Set(list.map(getMemberKey).filter(Boolean));

        if (knownIdsRef.current === null) {
          knownIdsRef.current = nextKeys;
        } else {
          const added = list.filter((m) => {
            const key = getMemberKey(m);
            return key && !knownIdsRef.current.has(key);
          });

          if (added.length > 0) {
            const addedKeys = added.map(getMemberKey);
            setNewMemberIds((prev) => Array.from(new Set([...prev, ...addedKeys])));

            const timer = window.setTimeout(() => {
              setNewMemberIds((prev) => prev.filter((id) => !addedKeys.includes(id)));
            }, 30000);
            clearTimersRef.current.push(timer);

            onNewMembersRef.current?.(added);
          }

          knownIdsRef.current = nextKeys;
        }

        setMembers(list);
        setTotalMembers(total);
        setLastCheckedAt(new Date());
      } catch (err) {
        if (!silent) {
          setError(err?.message || 'Gagal memuat daftar anggota');
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [classId, enabled]
  );

  useEffect(() => {
    if (!classId || !enabled) return;

    fetchMembers({ silent: false });

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchMembers({ silent: true });
      }
    }, intervalMs);

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        fetchMembers({ silent: true });
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [classId, enabled, intervalMs, fetchMembers]);

  useEffect(() => {
    return () => {
      clearTimersRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const isNewMember = useCallback(
    (member) => newMemberIds.includes(getMemberKey(member)),
    [newMemberIds]
  );

  return {
    members,
    totalMembers,
    loading,
    refreshing,
    lastCheckedAt,
    newMemberIds,
    isNewMember,
    error,
    refresh: () => fetchMembers({ silent: true }),
  };
}
