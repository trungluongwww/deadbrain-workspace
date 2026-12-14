import type { Workspace } from "@/utils/workspace";
export async function save(workspace: Workspace) {
  const response = await fetch("/api/workspace", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(workspace),
  });
  if (response.status === 409)
    throw Error("Dữ liệu đã đổi ở tab khác. Tải lại để xem phiên bản mới.");
  if (!response.ok)
    throw Error("Chưa lưu được dữ liệu (" + response.status + ")");
}
