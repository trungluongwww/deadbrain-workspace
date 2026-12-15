import type { TodoList } from "@/utils/todos";

export async function loadTodos(): Promise<TodoList> {
  const response = await fetch("/api/todos");
  if (!response.ok) throw Error("Không tải được công việc.");
  return response.json();
}
export async function saveTodos(data: TodoList) {
  const response = await fetch("/api/todos", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (response.status === 409)
    throw Error("Danh sách đã thay đổi ở tab khác. Hãy kiểm tra và thử lại.");
  if (!response.ok) throw Error("Không lưu được công việc.");
}
