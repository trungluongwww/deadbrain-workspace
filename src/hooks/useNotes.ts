import { useConfirm } from "@/components/ConfirmModal";
import { useLanguage } from "@/i18n";
import { useEffect, useRef, useState } from "react";
import { saveNote, removeNote } from "@/repositories/noteRepository";
import { newNote, type Note } from "@/utils/notes";

export function useNotes(initial: Note[]) {
  const { t } = useLanguage();
  const ask = useConfirm();
  const [notes, setNotes] = useState(initial);
  const [active, setActive] = useState(initial[0].id);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const latest = useRef(notes);
  const pending = useRef(new Map<string, Note>());
  const running = useRef<Promise<boolean> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  function display(next: Note[]) {
    latest.current = next;
    setNotes(next);
  }
  async function writePending() {
    try {
      setError("");
      while (pending.current.size) {
        const snapshot = pending.current.values().next().value!;
        await saveNote(snapshot);
        // Edits made while saving must use the revision just accepted by SQLite.
        const saved = {
          ...pending.current.get(snapshot.id)!,
          revision: snapshot.revision + 1,
        };
        if (pending.current.get(snapshot.id) === snapshot)
          pending.current.delete(snapshot.id);
        else pending.current.set(saved.id, saved);
        display(
          latest.current.map((note) => (note.id === saved.id ? saved : note)),
        );
      }
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Chưa lưu được ghi chú");
      return false;
    } finally {
      setSaving(false);
    }
  }
  function flush() {
    clearTimeout(timer.current);
    if (!running.current && pending.current.size) {
      setSaving(true);
      running.current = writePending().finally(() => {
        running.current = null;
      });
    }
    return running.current ?? Promise.resolve(true);
  }
  useEffect(() => {
    function warn(e: BeforeUnloadEvent) {
      if (!pending.current.size) return;
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      void flush();
    };
  }, []);
  function edit(patch: Partial<Pick<Note, "doc" | "title" | "strokes">>) {
    const current = latest.current.find((n) => n.id === active);
    if (!current || deleting) return;
    const note = { ...current, ...patch, updated: Date.now() };
    display([note, ...latest.current.filter((n) => n.id !== active)]);
    pending.current.set(active, note);
    setSaving(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, 350);
  }
  function select(id: string) {
    void flush();
    setActive(id);
  }
  function create() {
    const note = newNote();
    display([note, ...latest.current]);
    select(note.id);
  }
  async function discard() {
    if (!(await ask(t("Xóa ghi chú này cùng toàn bộ nét vẽ?")))) return;
    setDeleting(true);
    try {
      if (!(await flush())) return;
      const note = latest.current.find((n) => n.id === active)!;
      if (note.revision) await removeNote(note);
      const remaining = latest.current.filter((n) => n.id !== active);
      if (!remaining.length) remaining.push(newNote());
      display(remaining);
      setActive(remaining[0].id);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không thể xóa ghi chú");
    } finally {
      setDeleting(false);
    }
  }
  return {
    notes,
    note: notes.find((n) => n.id === active)!,
    select,
    create,
    discard,
    edit,
    saving,
    deleting,
    error,
    flush,
  };
}
