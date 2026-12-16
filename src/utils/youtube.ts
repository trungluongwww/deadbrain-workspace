import { z } from "zod";

export const videoIdSchema = z.string().regex(/^[\w-]{11}$/);
export function parseVideoId(input: string) {
  const value = input.trim();
  try {
    const url = new URL(
      /^https?:\/\//i.test(value) ? value : "https://" + value,
    );
    if (url.username || url.password || url.port) return null;
    const path = url.pathname.replace(/\/$/, "");
    let id: string | null | undefined;
    if (["youtu.be", "www.youtu.be"].includes(url.hostname)) id = path.slice(1);
    else if (
      [
        "youtube.com",
        "www.youtube.com",
        "m.youtube.com",
        "music.youtube.com",
      ].includes(url.hostname)
    ) {
      id =
        path === "/watch"
          ? url.searchParams.get("v")
          : path.match(/^\/(?:embed|shorts|live)\/([^/]+)$/)?.[1];
    }
    return videoIdSchema.safeParse(id).data ?? null;
  } catch {
    return null;
  }
}

export function watchUrl(id: string) {
  return "https://www.youtube.com/watch?v=" + id;
}

const albumId = z.string().regex(/^[a-f0-9]{32}$/);
function unique(values: string[]) {
  return new Set(values).size === values.length;
}
export const librarySchema = z
  .object({
    revision: z.number().int().nonnegative(),
    albums: z.array(
      z.object({ id: albumId, name: z.string().trim().min(1).max(80) }),
    ),
    videos: z.array(
      z.object({
        id: videoIdSchema,
        title: z.string().trim().min(1).max(250),
        addedAt: z.number().int().nonnegative(),
        albumIds: z.array(albumId).refine(unique),
      }),
    ),
  })
  .refine(({ albums, videos }) => {
    const ids = new Set(albums.map((a) => a.id));
    return (
      ids.size === albums.length &&
      unique(albums.map((a) => a.name.toLowerCase())) &&
      unique(videos.map((v) => v.id)) &&
      videos.every((v) => v.albumIds.every((id) => ids.has(id)))
    );
  });
export type Library = z.infer<typeof librarySchema>;
export type Video = Library["videos"][number];

export function filterVideos(
  videos: Video[],
  selected: string,
  search: string,
) {
  const query = search.trim().toLowerCase();
  return videos.filter(
    (v) =>
      (selected === "all" ||
        (selected === "none"
          ? !v.albumIds.length
          : v.albumIds.includes(selected))) &&
      v.title.toLowerCase().includes(query),
  );
}

export function nextVideo(visible: Video[], currentId: string) {
  const index = visible.findIndex((video) => video.id === currentId);
  return index < 0 ? undefined : visible[index + 1];
}

export function removeAlbum(data: Library, id: string): Library {
  return {
    ...data,
    albums: data.albums.filter((a) => a.id !== id),
    videos: data.videos.map((v) => ({
      ...v,
      albumIds: v.albumIds.filter((a) => a !== id),
    })),
  };
}
