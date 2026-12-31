import apiRequest from "../api/apiRequest";
import { refreshToken } from "../api/tokenRefresh";
import { conf } from "../conf";

// Extensionless URLs, like the rest of the app's API calls.
const PUBLIC_URL = `${conf.apiBaseURL}/gallery`;
const ADMIN_URL = `${conf.apiBaseURL}/admin/gallery`;

// Public endpoints only return albums enabled for the platform asking.
// This site always identifies as the website, including server-side fetches.
export const PLATFORM = "website";

const toQuery = (filters = {}) => {
  const clean = Object.fromEntries(
    Object.entries(filters).filter(
      ([, v]) => v !== undefined && v !== null && v !== "",
    ),
  );
  return new URLSearchParams(clean).toString();
};

// Public order = the order admins set by drag-and-drop (sort_order).
export const ALBUM_SORT = { sort_by: "sort_order", sort_dir: "asc" };
export const ALBUM_IMAGES_SORT = { images_sort_by: "sort_order", images_sort_dir: "asc" };
export const IMAGE_SORT = { sort_by: "sort_order", sort_dir: "asc" };
export const IMAGES_PER_PAGE = 24;
export const ALBUMS_PER_PAGE = 12;

// Public gallery URL with platform=website always set.
// Also used by server components (generateMetadata / page) via fetch().
export const publicGalleryUrl = (endpoint, filters = {}) =>
  `${PUBLIC_URL}/${endpoint}?${toQuery({
    platform: PLATFORM,
    ...filters,
  })}`;

const galleryServices = {
  /* =======================
     PUBLIC ROUTES
  ======================== */

  // Active, non-empty albums.
  // filters: page, limit, search, year, is_featured, sort_by, sort_dir
  getAlbums(filters = {}) {
    return apiRequest("GET", publicGalleryUrl("index", filters));
  },

  // One album by slug, with its first page of images.
  // extra: images_page, images_limit, images_sort_by, images_sort_dir
  getAlbum(slug, extra = {}) {
    return apiRequest("GET", publicGalleryUrl("index", { slug, ...extra }));
  },

  // Paginated images of an album (slug or id)
  getAlbumImages(album, filters = {}) {
    return apiRequest("GET", publicGalleryUrl("images", { album, ...filters }));
  },

  // One image by public_id (includes previous_id / next_id)
  getImage(publicId) {
    return apiRequest("GET", publicGalleryUrl("images", { id: publicId }));
  },

  /* =======================
     ADMIN: ALBUMS
  ======================== */

  // filters: page, limit, status, search, is_featured, year, sort_by, sort_dir
  getAdminAlbums(filters = {}, token) {
    return apiRequest("GET", `${ADMIN_URL}/index?${toQuery(filters)}`, null, token);
  },

  getAdminAlbum(id, token, extra = {}) {
    return apiRequest(
      "GET",
      `${ADMIN_URL}/index?${toQuery({ id, ...extra })}`,
      null,
      token,
    );
  },

  getStats(token) {
    return apiRequest("GET", `${ADMIN_URL}/index?action=stats`, null, token);
  },

  createAlbum(payload, token) {
    return apiRequest("POST", `${ADMIN_URL}/index`, payload, token);
  },

  updateAlbum(payload, token) {
    return apiRequest("PUT", `${ADMIN_URL}/index`, payload, token);
  },

  // Deletes the album, all its photos and their files
  deleteAlbum(id, token) {
    return apiRequest("DELETE", `${ADMIN_URL}/index`, { id }, token);
  },

  patchAlbum(payload, token) {
    return apiRequest("PATCH", `${ADMIN_URL}/index`, payload, token);
  },

  setCover(id, image_id, token) {
    return this.patchAlbum({ action: "set_cover", id, image_id }, token);
  },

  // image_ids = the full new order
  reorderImages(id, image_ids, token) {
    return this.patchAlbum({ action: "reorder_images", id, image_ids }, token);
  },

  // sort_by: taken_at, created_at, title, original_filename, file_size
  sortImages(id, sort_by, sort_dir, token) {
    return this.patchAlbum({ action: "sort_images", id, sort_by, sort_dir }, token);
  },

  reorderAlbums(album_ids, token) {
    return this.patchAlbum({ action: "reorder_albums", album_ids }, token);
  },

  /* =======================
     ADMIN: PHOTOS
  ======================== */

  // filters: album_id, page, limit, status, processing_status, search, sort_by, sort_dir
  getAdminImages(filters = {}, token) {
    return apiRequest("GET", `${ADMIN_URL}/images?${toQuery(filters)}`, null, token);
  },

  // Image + variants[]
  getAdminImage(id, token) {
    return apiRequest("GET", `${ADMIN_URL}/images?${toQuery({ id })}`, null, token);
  },

  updateImage(payload, token) {
    return apiRequest("PUT", `${ADMIN_URL}/images`, payload, token);
  },

  patchImages(payload, token) {
    return apiRequest("PATCH", `${ADMIN_URL}/images`, payload, token);
  },

  setImagesStatus(image_ids, status, token) {
    return this.patchImages({ action: "set_status", image_ids, status }, token);
  },

  moveImages(image_ids, album_id, token) {
    return this.patchImages({ action: "move", image_ids, album_id }, token);
  },

  regenerateImages(image_ids, token) {
    return this.patchImages({ action: "regenerate", image_ids }, token);
  },

  deleteImages(ids, token) {
    return apiRequest("DELETE", `${ADMIN_URL}/images`, { ids }, token);
  },

  /**
   * Upload files with XHR so we get upload progress.
   * Resolves { status, data } — never rejects (status 0 = network error).
   * Retries once after refreshing the token on 401.
   */
  uploadImages({ albumId, files, token, status, allowDuplicates, onProgress, signal }) {
    const send = (accessToken) =>
      new Promise((resolve) => {
        const form = new FormData();
        form.append("album_id", albumId);
        files.forEach((file) => form.append("files[]", file));
        if (status) form.append("status", status);
        if (allowDuplicates) form.append("allow_duplicates", "1");

        const xhr = new XMLHttpRequest();
        xhr.open("POST", `${ADMIN_URL}/images`);
        xhr.withCredentials = true;
        if (accessToken) xhr.setRequestHeader("Authorization", `Bearer ${accessToken}`);

        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) onProgress?.(e.loaded / e.total);
        };
        // Bytes are on the server; it is now processing the photos
        xhr.upload.onload = () => onProgress?.(1);

        xhr.onload = () => {
          let data = {};
          try {
            data = JSON.parse(xhr.responseText);
          } catch {}
          resolve({ status: xhr.status, data });
        };
        xhr.onerror = () =>
          resolve({ status: 0, data: { message: "Network error" } });
        xhr.onabort = () =>
          resolve({ status: 0, data: { message: "Cancelled" }, aborted: true });

        signal?.addEventListener("abort", () => xhr.abort());
        xhr.send(form);
      });

    return send(token).then(async (res) => {
      if (res.status !== 401 || !token) return res;
      const newToken = await refreshToken();
      if (!newToken) return { status: 401, data: { message: "Session expired" } };
      return send(newToken);
    });
  },
};

export default galleryServices;

/* =======================
   HELPERS
======================== */

// A call is OK when HTTP succeeded and the API did not return status:false.
export const isOk = (res) => res?.success && res?.data?.status !== false;

export const errorOf = (res, fallback = "Something went wrong") =>
  res?.data?.message || res?.data?.error || res?.error || fallback;

// Boolean flag from the API (true/false or 1/0); missing means the default.
export const flag = (value, fallback = true) =>
  value === undefined || value === null ? fallback : value === true || Number(value) === 1;

// List endpoints return { data: [...] }; some nested lists may be plain arrays.
export const listOf = (value) =>
  Array.isArray(value) ? value : Array.isArray(value?.data) ? value.data : [];

export const formatBytes = (bytes) => {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let v = n / 1024;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v.toFixed(v < 10 ? 1 : 0)} ${units[i]}`;
};

// "2026-03-14" → "14 Mar 2026"
export const formatDate = (value) => {
  if (!value) return "";
  const d = new Date(String(value).replace(" ", "T"));
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

// Human-readable EXIF rows, skipping empty values
export const exifRows = (exif) => {
  if (!exif) return [];
  const camera = [exif.make, exif.model].filter(Boolean).join(" ");
  return [
    ["Camera", camera],
    ["Lens", exif.lens],
    ["Aperture", exif.aperture && (String(exif.aperture).startsWith("f") ? exif.aperture : `f/${exif.aperture}`)],
    ["Shutter", exif.exposure_time && `${exif.exposure_time}${String(exif.exposure_time).endsWith("s") ? "" : "s"}`],
    ["ISO", exif.iso],
    ["Focal length", exif.focal_length && `${exif.focal_length}${String(exif.focal_length).endsWith("mm") ? "" : "mm"}`],
  ].filter(([, v]) => v);
};
