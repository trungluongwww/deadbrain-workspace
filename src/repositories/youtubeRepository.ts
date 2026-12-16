import type { Library } from "@/utils/youtube";
const api = "/api/youtube";
export async function loadLibrary(): Promise<Library> {
  const response = await fetch(api);
  if (!response.ok) throw Error();
  return response.json();
}
export async function fetchTitle(
  id: string,
  signal: AbortSignal,
): Promise<string> {
  const response = await fetch(api + "?videoId=" + encodeURIComponent(id), {
    signal,
  });
  if (!response.ok) throw Error();
  return (await response.json()).title;
}
export async function saveLibrary(data: Library) {
  const response = await fetch(api, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (response.status === 409) return false;
  if (!response.ok) throw Error();
  return true;
}
