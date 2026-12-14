import type { Note } from "@/utils/notes";
async function send(
  method: "PUT" | "DELETE",
  body: Pick<Note, "id" | "revision">,
) {
  const result = await fetch("/api/notes", {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (result.status === 409)
    throw Error(
      "Ghi chú đã thay đổi ở tab khác. Sao chép nội dung rồi tải lại trang.",
    );
  if (result.status === 413)
    throw Error("Ghi chú vượt quá 8 MB. Hãy giảm bớt nội dung.");
  if (!result.ok) throw Error("Không thể lưu ghi chú (" + result.status + ")");
}
export function saveNote(note: Note) {
  return send("PUT", note);
}
export function removeNote({ id, revision }: Note) {
  return send("DELETE", { id, revision });
}
