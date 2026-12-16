import test from "node:test";
import assert from "node:assert/strict";
import {
  parseVideoId,
  nextVideo,
  filterVideos,
  librarySchema,
  removeAlbum,
  watchUrl,
} from "../src/utils/youtube.ts";
const id = "Aa_b23-Xy99";
test("Chuẩn hóa các link YouTube về cùng một ID", () => {
  for (const url of [
    watchUrl(id) + "&list=abc",
    "youtu.be/" + id + "?t=20",
    "https://m.youtube.com/shorts/" + id,
    "youtube.com/live/" + id,
    "youtube.com/embed/" + id,
    "https://music.youtube.com/watch?v=" + id,
  ])
    assert.equal(parseVideoId(url), id);
});
test("Từ chối tên miền giả, playlist và ID sai", () => {
  for (const url of [
    "",
    "https://youtube.com.example.com/watch?v=" + id,
    "youtube.com@evil.com/watch?v=" + id,
    "youtube.com/playlist?list=" + id,
    "youtu.be/abc",
    "youtu.be/" + id + "/more",
    "javascript:alert(1)",
  ])
    assert.equal(parseVideoId(url), null);
});
const a = "a".repeat(32),
  b = "b".repeat(32);
const video = { id, title: "Video", albumIds: [a, b], addedAt: 1 };
test("Danh sách phát tiếp chỉ gồm video khớp cả album và từ khóa", () => {
  const outside = { ...video, id: "aaaaaaaaaaa", albumIds: [] };
  const other = { ...video, id: "bbbbbbbbbbb", title: "Khác" };
  const last = { ...video, id: "ccccccccccc", albumIds: [a] };
  const items = [video, outside, other, last];
  const queue = filterVideos(items, a, " VIDEO ");
  assert.deepEqual(queue, [video, last]);
  assert.equal(nextVideo(queue, video.id), last);
  assert.deepEqual(filterVideos(items, "none", ""), [outside]);
  assert.deepEqual(filterVideos(items, "all", ""), items);
});
test("Tự phát theo danh sách đang lọc, dừng ở cuối hoặc khi video bị ẩn", () => {
  const second = { ...video, id: "aaaaaaaaaaa" };
  const third = { ...video, id: "bbbbbbbbbbb" };
  assert.equal(nextVideo([video, second, third], video.id), second);
  assert.equal(nextVideo([video, third], video.id), third);
  assert.equal(nextVideo([video, third], third.id), undefined);
  assert.equal(nextVideo([video, third], second.id), undefined);
  assert.equal(nextVideo([], video.id), undefined);
});
const data = {
  revision: 0,
  albums: [
    { id: a, name: "Nhạc" },
    { id: b, name: "Học" },
  ],
  videos: [video],
};
test("Xóa album giữ nguyên video và các album khác", () => {
  assert.ok(librarySchema.safeParse(data).success);
  const next = removeAlbum(data, a);
  assert.deepEqual(next.videos[0].albumIds, [b]);
  assert.deepEqual(removeAlbum(next, b).videos, [{ ...video, albumIds: [] }]);
  assert.deepEqual(video.albumIds, [a, b]);
});
test("Từ chối video trùng, album trùng và tham chiếu sai", () => {
  for (const changes of [
    { videos: [video, video] },
    { albums: [] },
    { albums: [data.albums[0], { id: b, name: " nhạc " }] },
    { videos: [{ ...video, albumIds: [a, a] }] },
    { videos: [{ ...video, title: " " }] },
  ])
    assert.equal(
      librarySchema.safeParse({ ...data, ...changes }).success,
      false,
    );
});
