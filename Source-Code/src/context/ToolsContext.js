import React, { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState } from 'react';
import { useAuth } from './AuthContext';
import { createId, readJSON, STORAGE_KEYS, writeJSON } from '../utils/storage';
import { sampleTools } from '../utils/sampleTools';

const ToolsContext = createContext(null);

function reducer(state, action) {
  switch (action.type) {
    case 'SET_TOOLS':
      return { ...state, items: action.items };
    case 'ADD_TOOL':
      return { ...state, items: [action.tool, ...state.items] };
    case 'UPDATE_TOOL':
      return {
        ...state,
        items: state.items.map((t) => (t.id === action.tool.id ? action.tool : t)),
      };
    case 'DELETE_TOOL':
      return { ...state, items: state.items.filter((t) => t.id !== action.id) };
    default:
      return state;
  }
}

export function ToolsProvider({ children }) {
  const { user } = useAuth();
  const [state, dispatch] = useReducer(reducer, { items: [] });
  const [loading, setLoading] = useState(true);
  const [loadedUserId, setLoadedUserId] = useState(null);

  // Load shared neighbourhood listings (seeded once) plus the signed-in user's own listings.
  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setLoadedUserId(null);
      try {
        const seeded = await readJSON(STORAGE_KEYS.seeded, false);
        let community = await readJSON(STORAGE_KEYS.communityTools, null);
        if (!seeded || !Array.isArray(community)) {
          community = sampleTools;
          await Promise.all([
            writeJSON(STORAGE_KEYS.communityTools, community),
            writeJSON(STORAGE_KEYS.seeded, true),
          ]);
        }
        const own = user ? await readJSON(STORAGE_KEYS.toolsForUser(user.id), []) : [];
        if (!active) return;
        dispatch({ type: 'SET_TOOLS', items: [...own, ...community] });
        setLoadedUserId(user?.id || null);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [user?.id]);

  // Persist whenever tool data changes. Only the signed-in user's own listings are mutated,
  // and each user's listings are saved under a user-specific AsyncStorage key.
  useEffect(() => {
    if (loading || !user || loadedUserId !== user.id) return;
    const ownTools = state.items.filter((t) => t.ownerId === user.id);
    writeJSON(STORAGE_KEYS.toolsForUser(user.id), ownTools).catch(() => {});
  }, [state.items, loading, user?.id, loadedUserId]);

  const addTool = useCallback((form) => {
    if (!user) return { ok: false, error: 'Please sign in first' };
    const now = new Date().toISOString();
    const tool = {
      id: createId('tool'),
      name: String(form.name || '').trim(),
      category: form.category,
      description: String(form.description || '').trim(),
      image: form.image || '🧰',
      ownerId: user.id,
      ownerName: user.name,
      location: form.location || user.location || 'Neighbourhood',
      condition: form.condition || 'Good',
      dailyPrice: Number(form.dailyPrice || 0),
      weekendPrice: Number(form.weekendPrice || form.dailyPrice || 0),
      deposit: Number(form.deposit || 0),
      available: form.available !== false,
      availableDates: Array.isArray(form.availableDates) ? form.availableDates : [],
      createdAt: now,
    };
    dispatch({ type: 'ADD_TOOL', tool });
    return { ok: true, tool };
  }, [user]);

  const updateTool = useCallback((toolId, updates) => {
    if (!user) return { ok: false, error: 'Please sign in first' };
    const existing = state.items.find((t) => t.id === toolId);
    if (!existing) return { ok: false, error: 'Tool not found' };
    if (existing.ownerId !== user.id) return { ok: false, error: 'You can only manage your own listings' };
    const tool = { ...existing, ...updates, id: existing.id, ownerId: existing.ownerId };
    dispatch({ type: 'UPDATE_TOOL', tool });
    return { ok: true, tool };
  }, [state.items, user]);

  const deleteTool = useCallback((toolId) => {
    if (!user) return { ok: false, error: 'Please sign in first' };
    const existing = state.items.find((t) => t.id === toolId);
    if (!existing) return { ok: false, error: 'Tool not found' };
    if (existing.ownerId !== user.id) return { ok: false, error: 'You can only delete your own listings' };
    dispatch({ type: 'DELETE_TOOL', id: toolId });
    return { ok: true };
  }, [state.items, user]);

  const getToolById = useCallback((id) => state.items.find((t) => t.id === id) || null, [state.items]);
  const myTools = useMemo(() => state.items.filter((t) => t.ownerId === user?.id), [state.items, user?.id]);

  const value = useMemo(
    () => ({
      tools: state.items,
      myTools,
      loading,
      addTool,
      updateTool,
      deleteTool,
      getToolById,
    }),
    [state.items, myTools, loading, addTool, updateTool, deleteTool, getToolById],
  );

  return <ToolsContext.Provider value={value}>{children}</ToolsContext.Provider>;
}

export function useTools() {
  const ctx = useContext(ToolsContext);
  if (!ctx) throw new Error('useTools must be used inside ToolsProvider');
  return ctx;
}

export default ToolsContext;
