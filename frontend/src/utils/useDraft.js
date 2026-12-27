import { useEffect, useState } from 'react';
import { useUser } from '../context/UserContext';
import { DRAFT_PREFIX } from './drafts';

const read = (key, initial) => {
  try {
    const saved = Object.entries(JSON.parse(localStorage.getItem(key)) || {});
    return Object.fromEntries(saved.filter(([field, value]) => typeof value === typeof initial[field]));
  } catch {
    return {}; // damaged draft
  }
};

/**
 * Form state that survives closing the page. Only the fields that differ from `initialForm`
 * are saved, separately for each user, in this browser.
 */
const useDraft = (name, initialForm) => {
  const { user } = useUser();
  const key = `${DRAFT_PREFIX}${name}_${user._id}`;
  const [initial] = useState(initialForm);
  const [form, setForm] = useState(() => ({ ...initial, ...read(key, initial) }));
  const [restored, setRestored] = useState(() => Object.keys(read(key, initial)).length > 0);

  useEffect(() => {
    const changed = Object.entries(form).filter(([field, value]) => value !== initial[field]);
    try {
      if (changed.length) localStorage.setItem(key, JSON.stringify(Object.fromEntries(changed)));
      else localStorage.removeItem(key);
    } catch {
      // Storage is full or blocked: the form still works, without a draft
    }
  }, [form, initial, key]);

  const clearDraft = () => {
    setForm(initial);
    setRestored(false);
  };

  return { form, setForm, restored, clearDraft };
};

export default useDraft;
