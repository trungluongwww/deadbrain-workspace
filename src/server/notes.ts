import { database } from "./database";
import type { Note } from "@/utils/notes";

function notesDb() {
  const db = database();
  db.exec(
    "CREATE TABLE IF NOT EXISTS notes (id TEXT PRIMARY KEY, revision INTEGER NOT NULL, updated INTEGER NOT NULL, body TEXT NOT NULL)",
  );
  return db;
}
export function listNotes(): Note[] {
  return notesDb()
    .prepare(
      "SELECT id, revision, updated, body FROM notes ORDER BY updated DESC",
    )
    .all()
    .map(({ body, ...row }) => ({ ...row, ...JSON.parse(String(body)) }));
}
export function writeNote({
  id,
  revision,
  title,
  doc,
  strokes,
}: Omit<Note, "updated">) {
  const body = JSON.stringify({ title, doc, strokes });
  const updated = Date.now();
  const db = notesDb();
  const result =
    revision === 0
      ? db
          .prepare(
            "INSERT INTO notes VALUES (?,1,?,?) ON CONFLICT(id) DO NOTHING",
          )
          .run(id, updated, body)
      : db
          .prepare(
            "UPDATE notes SET revision=revision+1, updated=?, body=? WHERE id=? AND revision=?",
          )
          .run(updated, body, id, revision);
  return result.changes === 1;
}
export function deleteNote(id: string, revision: number) {
  return (
    notesDb()
      .prepare("DELETE FROM notes WHERE id=? AND revision=?")
      .run(id, revision).changes === 1
  );
}
