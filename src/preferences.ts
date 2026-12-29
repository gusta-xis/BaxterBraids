import { useEffect, useState } from 'react';

const key = 'baxter:preferences:v1';
const prefix = 'baxter:favorite:';
type Choice = 'device' | 'visit';

function readChoice(): Choice | null {
  try {
    const choice = JSON.parse(localStorage.getItem(key) || 'null')?.choice;
    if (choice === 'device' || choice === 'visit') return choice;
  } catch { /* Sem uma decisão válida, usar somente a memória. */ }
  return null;
}

function readFavorites(choice: Choice | null) {
  const ids = new Set<string>();
  if (choice === 'device') {
    for (const name of Object.keys(localStorage)) {
      if (name.startsWith(prefix) && localStorage.getItem(name) === '1') ids.add(name.slice(prefix.length));
    }
  }
  return ids;
}

function initialState() {
  try {
    const choice = readChoice();
    return { choice, ids: readFavorites(choice) };
  } catch {
    return { choice: null, ids: new Set<string>() };
  }
}

export function useFavorites() {
  const [{ choice, ids }, setState] = useState(initialState);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key === null || event.key === key || event.key.startsWith(prefix)) {
        setState(initialState());
        setNotice('');
      }
    }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  function choose(next: Choice) {
    const keep = next === 'device';
    const selected = !keep && choice === 'device' ? new Set<string>() : new Set(ids);
    try {
      if (!keep) {
        // Remover inclusive favoritos antigos, preservando outros dados do site.
        for (const name of Object.keys(localStorage)) {
          if (name.startsWith(prefix)) localStorage.removeItem(name);
        }
      }
      localStorage.setItem(key, JSON.stringify({ choice: next, at: new Date().toISOString() }));
      if (keep) {
        for (const id of readFavorites(next)) selected.add(id);
        for (const id of ids) localStorage.setItem(prefix + id, '1');
      }
      setNotice(keep ? 'Preferência salva neste navegador.' : 'Os favoritos ficam só nesta visita.');
    } catch {
      setNotice('Não foi possível atualizar o armazenamento. Para apagar dados anteriores, limpe os dados deste site no navegador.');
      setState({ choice: 'visit', ids });
      return;
    }
    setState({ choice: next, ids: selected });
  }

  function toggle(id: string) {
    const updated = new Set(ids);
    if (updated.has(id)) updated.delete(id);
    else updated.add(id);
    setNotice('');
    if (choice === 'device' && readChoice() === 'device') {
      try {
        if (updated.has(id)) localStorage.setItem(prefix + id, '1');
        else localStorage.removeItem(prefix + id);
      } catch {
        setNotice('Não foi possível salvar a alteração neste navegador.');
      }
    }
    setState({ choice, ids: updated });
  }

  return { choice, ids, choose, toggle, notice };
}

export type Favorites = ReturnType<typeof useFavorites>;
