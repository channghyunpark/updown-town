import { readVersionedSave, versionedKey } from './appVersion';
import { useRef, useState } from 'react';
import { addRevisit, ALBUM_KEY, ALBUM_VERSION, decodeAlbum, Memory, Revisit, StoryNote, upsertNote } from '../shared/storyMemory.mjs';
export function useStoryAlbum() {
  const [notes, setNotes] = useState<StoryNote[]>(() => { try { return decodeAlbum(readVersionedSave(ALBUM_KEY)); } catch { return []; } });
  const latest = useRef(notes);
  const [saveOk, setSaveOk] = useState(true);
  function persist(next: StoryNote[]) {
    latest.current = next; setNotes(next);
    try { localStorage.setItem(versionedKey(ALBUM_KEY), JSON.stringify({ version: ALBUM_VERSION, notes: next })); setSaveOk(true); } catch { setSaveOk(false); }
  }
  return { notes, saveOk,
    save: (memory: Memory) => persist(upsertNote(latest.current, memory)),
    revisit: (id: string, value: Omit<Revisit, 'createdAt'>) => persist(addRevisit(latest.current, id, value)),
    remove: (id: string) => persist(latest.current.filter(note => note.id !== id)),
  };
}
export type StoryAlbumState = ReturnType<typeof useStoryAlbum>;
