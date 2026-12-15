import { createContext, useContext, useState } from 'react';

const ShortlistContext = createContext(null);

export function ShortlistProvider({ children }) {
  const [savedSpaces, setSavedSpaces] = useState([]);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const toggleSave = (space) => {
    setSavedSpaces((prev) =>
      prev.some((s) => s.id === space.id)
        ? prev.filter((s) => s.id !== space.id)
        : [...prev, space]
    );
  };

  const isSaved = (id) => savedSpaces.some((s) => s.id === id);

  return (
    <ShortlistContext.Provider value={{ savedSpaces, toggleSave, isSaved, drawerOpen, setDrawerOpen }}>
      {children}
    </ShortlistContext.Provider>
  );
}

export function useShortlist() {
  const ctx = useContext(ShortlistContext);
  if (!ctx) throw new Error('useShortlist must be used within a ShortlistProvider');
  return ctx;
}
