'use client';
import { useEffect, useState } from 'react';

const defaults = { language:'es', theme:'light', font:'serif', scale:100, country:'MX', favorites:[], viewed:[], outfit:[], entryDate:'', visits:0, streak:0, points:0, earned:[], photo:'', photoType:'body', snapshots:{} };
const storageKey = 'dressme-v1';

export function localDay(date = new Date()) {
  return [date.getFullYear(), date.getMonth()+1, date.getDate()].join('-');
}

export function useWardrobe() {
  const [state, setState] = useState(defaults);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  useEffect(() => {
    let saved = defaults;
    try { saved = {...defaults, ...JSON.parse(localStorage.getItem(storageKey) || '{}')}; }
    catch { setStorageError(true); }
    try {
      if (!sessionStorage.getItem(storageKey)) {
        saved.visits++;
        sessionStorage.setItem(storageKey,'1');
      }
    } catch { setStorageError(true); }
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate()-1);
    const today = localDay();
    if (saved.entryDate !== today) {
      saved.streak = saved.entryDate === localDay(yesterday) ? saved.streak + 1 : 1;
      saved.entryDate = today;
    }
    setState(saved);
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    document.documentElement.style.fontSize = state.scale + '%';
    document.documentElement.dataset.theme = state.theme;
    document.documentElement.dataset.font = state.font;
    try { localStorage.setItem(storageKey,JSON.stringify(state)); }
    catch { setStorageError(true); }
  }, [state,ready]);
  useEffect(() => {
    if (!ready) return;
    const updateDay = () => {
      const today = localDay();
      const previous = new Date();
      previous.setDate(previous.getDate()-1);
      setState(current => current.entryDate === today ? current : {
        ...current, entryDate:today, streak:current.entryDate === localDay(previous) ? current.streak+1 : 1,
      });
    };
    const interval = setInterval(updateDay,30000);
    return () => clearInterval(interval);
  }, [ready]);
  const patch = values => setState(current => ({...current,...values}));
  function mark(item) {
    setState(current => ({
      ...current,
      viewed:[item.id,...current.viewed.filter(id => id !== item.id)].slice(0,80),
      snapshots:{...current.snapshots,[item.id]:item},
    }));
  }
  function favorite(item) {
    setState(current => ({
      ...current, snapshots:{...current.snapshots,[item.id]:item},
      favorites:current.favorites.includes(item.id) ? current.favorites.filter(id => id !== item.id) : [...current.favorites,item.id],
    }));
  }
  function award(key, points) {
    setState(current => current.earned.includes(key) ? current : {
      ...current, points:current.points+points, earned:[...current.earned,key],
    });
  }
  return {state,patch,mark,favorite,award,storageError};
}
