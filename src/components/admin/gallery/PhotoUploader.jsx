/* eslint-disable react-hooks/refs -- refs mirror the latest props for the upload queue */
"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Badge,
  Box,
  Button,
  Flex,
  IconButton,
  Progress,
  SegmentedControl,
  Text,
} from "@radix-ui/themes";
import {
  FaCheckCircle,
  FaCloudUploadAlt,
  FaExclamationCircle,
  FaImage,
  FaRedo,
  FaTimes,
} from "react-icons/fa";
import galleryServices, { formatBytes } from "@/lib/services/galleryServices";

const ACCEPT = "image/jpeg,image/png,image/webp,image/gif,image/avif";
const ACCEPTED_TYPES = ACCEPT.split(",");
const ACCEPTED_EXT = /\.(jpe?g|png|webp|gif|avif)$/i;
const MAX_FILE_BYTES = 50 * 1024 * 1024;
const FILES_PER_REQUEST = 3;
const PARALLEL_REQUESTS = 2;
// Keep each request well under typical post_max_size limits
const MAX_BATCH_BYTES = 40 * 1024 * 1024;

// "64M" → bytes
const parseIniSize = (value) => {
  const m = String(value || "").trim().match(/^(\d+(?:\.\d+)?)\s*([kmg])?b?$/i);
  if (!m) return null;
  const n = parseFloat(m[1]);
  const mult = { k: 1024, m: 1024 ** 2, g: 1024 ** 3 }[(m[2] || "").toLowerCase()] || 1;
  return n * mult;
};

const STATUS_BADGE = {
  queued: ["gray", "Queued"],
  uploading: ["blue", "Uploading"],
  processing: ["amber", "Processing…"],
  done: ["green", "Uploaded"],
  duplicate: ["orange", "Already in album"],
  error: ["red", "Failed"],
  invalid: ["red", "Not allowed"],
};

const ACTIVE = ["queued", "uploading", "processing"];

let keySeq = 0;

/**
 * Drag-and-drop uploader with a small request queue.
 * Large photos take seconds each to process on the server, so files go up
 * 1–3 per request with at most 2 requests in flight.
 *
 * limits = stats.image_processing (optional) to respect server PHP limits.
 */
/**
 * open / onOpenChange control the upload window. The component stays mounted
 * while closed, so the queue keeps running and a small progress card shows.
 */
export default function PhotoUploader({
  albumId,
  albumTitle,
  token,
  limits,
  open,
  onOpenChange,
  onUploaded,
  onIdle,
}) {
  const [items, setItems] = useState([]);
  const [dragOver, setDragOver] = useState(false);
  const [uploadStatus, setUploadStatus] = useState("active");
  const inputRef = useRef(null);

  // The queue workers read/write through refs to avoid stale state
  const itemsRef = useRef([]);
  const workers = useRef(0);
  const tokenRef = useRef(token);
  const statusRef = useRef(uploadStatus);
  tokenRef.current = token;
  statusRef.current = uploadStatus;

  const serverMaxFile = parseIniSize(limits?.upload_max_filesize);
  const serverMaxPost = parseIniSize(limits?.post_max_size);
  const maxFileBytes = Math.min(MAX_FILE_BYTES, serverMaxFile || Infinity);
  const maxBatchBytes = Math.min(MAX_BATCH_BYTES, serverMaxPost ? serverMaxPost * 0.9 : Infinity);
  const maxBatchFiles = Math.max(1, Math.min(FILES_PER_REQUEST, Number(limits?.max_file_uploads) || Infinity));

  const commit = (updater) => {
    itemsRef.current = updater(itemsRef.current);
    setItems(itemsRef.current);
  };
  const patch = (keys, change) =>
    commit((list) =>
      list.map((it) =>
        keys.includes(it.key) ? { ...it, ...(typeof change === "function" ? change(it) : change) } : it,
      ),
    );

  const running = items.some((it) => ACTIVE.includes(it.status));

  // Warn before closing the tab while uploads are running
  useEffect(() => {
    if (!running) return;
    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [running]);

  // Next request: up to 3 queued files, under the byte budget
  const takeBatch = () => {
    const batch = [];
    let bytes = 0;
    for (const it of itemsRef.current) {
      if (it.status !== "queued") continue;
      if (batch.length > 0) {
        if (it.solo || batch[0].solo) break;
        if (batch.length >= maxBatchFiles || bytes + it.file.size > maxBatchBytes) break;
        // Keep duplicate-retries in their own request (allow_duplicates applies to all)
        if (Boolean(it.allowDuplicates) !== Boolean(batch[0].allowDuplicates)) continue;
      }
      batch.push(it);
      bytes += it.file.size;
    }
    if (batch.length) patch(batch.map((b) => b.key), { status: "uploading", progress: 0, message: "" });
    return batch;
  };

  const handleResponse = (batch, res) => {
    const keys = batch.map((b) => b.key);

    if (res.status === 413) {
      if (batch.length > 1) {
        // Too big together: send these one at a time
        patch(keys, { status: "queued", solo: true, progress: 0 });
      } else {
        patch(keys, {
          status: "error",
          message: "File is too large for the server upload limit.",
        });
      }
      return [];
    }

    const results = Array.isArray(res.data?.results) ? res.data.results : [];
    if (results.length === 0) {
      patch(keys, {
        status: "error",
        message:
          res.data?.message ||
          res.data?.error ||
          (res.status === 0 ? "Network error" : `Upload failed (HTTP ${res.status})`),
      });
      return [];
    }

    // Match each result to its file by name (falling back to position)
    const unused = [...results];
    const uploaded = [];
    batch.forEach((it, i) => {
      let r = unused.find((x) => x?.original_filename === it.file.name);
      if (!r && results.length === batch.length && unused.includes(results[i])) r = results[i];
      if (r) unused.splice(unused.indexOf(r), 1);

      const ok = r && !r.duplicate_of && (r.status === true || r.status === "success" || r.image);
      if (ok) {
        if (r.image) uploaded.push(r.image);
        patch([it.key], { status: "done", progress: 1, message: "" });
      } else if (r?.duplicate_of) {
        patch([it.key], {
          status: "duplicate",
          message: r.message || "This photo is already in the album.",
        });
      } else {
        patch([it.key], {
          status: "error",
          message: r?.message || res.data?.message || "Upload failed",
        });
      }
    });
    return uploaded.filter(Boolean);
  };

  const worker = useCallback(async () => {
    workers.current += 1;
    try {
      for (let batch = takeBatch(); batch.length; batch = takeBatch()) {
        const keys = batch.map((b) => b.key);
        const res = await galleryServices.uploadImages({
          albumId,
          files: batch.map((b) => b.file),
          token: tokenRef.current,
          status: statusRef.current,
          allowDuplicates: batch[0].allowDuplicates,
          onProgress: (fraction) =>
            patch(keys, (it) =>
              it.status === "uploading" || it.status === "processing"
                ? { progress: fraction, status: fraction >= 1 ? "processing" : "uploading" }
                : {},
            ),
        });
        const uploaded = handleResponse(batch, res);
        if (uploaded.length) onUploaded?.(uploaded);
      }
    } finally {
      workers.current -= 1;
      if (workers.current === 0 && !itemsRef.current.some((it) => ACTIVE.includes(it.status))) {
        onIdle?.();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [albumId, onUploaded, onIdle, maxBatchBytes, maxBatchFiles]);

  const pump = () => {
    while (workers.current < PARALLEL_REQUESTS && itemsRef.current.some((it) => it.status === "queued")) {
      worker();
      // worker() synchronously claims a batch; stop if nothing is left to claim
      if (!itemsRef.current.some((it) => it.status === "queued")) break;
    }
  };

  const addFiles = (fileList) => {
    const added = Array.from(fileList || []).map((file) => {
      const isHeic = /\.(heic|heif)$/i.test(file.name) || /heic|heif/i.test(file.type);
      let message = "";
      if (isHeic) message = "HEIC is not supported. Export the photo as JPEG and upload again.";
      else if (!ACCEPTED_TYPES.includes(file.type) && !ACCEPTED_EXT.test(file.name))
        message = "Only JPEG, PNG, WebP, GIF and AVIF images are allowed.";
      else if (file.size > maxFileBytes)
        message = `File is larger than ${formatBytes(maxFileBytes)}.`;
      return {
        key: `${Date.now()}-${keySeq++}`,
        file,
        status: message ? "invalid" : "queued",
        progress: 0,
        message,
      };
    });
    if (!added.length) return;
    commit((list) => [...list, ...added]);
    pump();
  };

  const retry = (it, allowDuplicates = false) => {
    patch([it.key], { status: "queued", progress: 0, message: "", allowDuplicates });
    pump();
  };

  const retryAllFailed = () => {
    const failed = itemsRef.current.filter((it) => it.status === "error");
    patch(failed.map((it) => it.key), { status: "queued", progress: 0, message: "" });
    pump();
  };

  const remove = (it) => commit((list) => list.filter((x) => x.key !== it.key));

  const clearFinished = () =>
    commit((list) => list.filter((it) => !["done", "invalid", "duplicate"].includes(it.status)));

  const count = (s) => items.filter((it) => it.status === s).length;
  const doneCount = count("done");
  const failedCount = count("error") + count("invalid");
  const duplicateCount = count("duplicate");
  const activeCount = items.filter((it) => ACTIVE.includes(it.status)).length;
  const settled = items.length - activeCount;
  // Uploaded-but-processing files count as 90% done
  const overall = items.length
    ? items.reduce((sum, it) => sum + (ACTIVE.includes(it.status) ? it.progress * 0.9 : 1), 0) /
      items.length
    : 0;

  const close = () => onOpenChange?.(false);

  // Esc closes the window (the queue keeps running)
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onOpenChange?.(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  const chooseFiles = () => inputRef.current?.click();

  const statusIcon = (it) => {
    if (it.status === "done") return <FaCheckCircle color="var(--green-9)" />;
    if (it.status === "error" || it.status === "invalid")
      return <FaExclamationCircle color="var(--red-9)" />;
    if (it.status === "duplicate") return <FaExclamationCircle color="var(--orange-9)" />;
    return <FaImage color="var(--gray-8)" />;
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ACCEPT}
        hidden
        onChange={(e) => {
          addFiles(e.target.files);
          e.target.value = "";
        }}
      />

      {/* ================= UPLOAD WINDOW (stays mounted) ================= */}
      <div
        className="gup-overlay"
        style={{ display: open ? "flex" : "none" }}
        onMouseDown={(e) => e.target === e.currentTarget && close()}
      >
        <div className="gup-modal" role="dialog" aria-modal="true" aria-label="Add photos">
          <Flex className="gup-header" justify="between" align="start" gap="3">
            <Box style={{ minWidth: 0 }}>
              <Text as="div" size="4" weight="bold">
                Add photos
              </Text>
              <Text as="div" size="1" color="gray" truncate>
                {albumTitle ? `To "${albumTitle}" · ` : ""}Originals are kept at full quality
              </Text>
            </Box>
            <Flex align="center" gap="2" style={{ flexShrink: 0 }}>
              <Text size="1" color="gray">
                Upload as
              </Text>
              <SegmentedControl.Root value={uploadStatus} onValueChange={setUploadStatus} size="1">
                <SegmentedControl.Item value="active">Visible</SegmentedControl.Item>
                <SegmentedControl.Item value="inactive">Hidden</SegmentedControl.Item>
              </SegmentedControl.Root>
              <IconButton variant="ghost" color="gray" onClick={close} aria-label="Close">
                <FaTimes />
              </IconButton>
            </Flex>
          </Flex>

          <div className="gup-body">
            <div
              role="button"
              tabIndex={0}
              onClick={chooseFiles}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && chooseFiles()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                addFiles(e.dataTransfer.files);
              }}
              className={`gup-drop${dragOver ? " over" : ""}${items.length ? " compact" : ""}`}
            >
              <FaCloudUploadAlt size={items.length ? 24 : 44} color="var(--accent-9)" />
              <Box>
                <Text as="div" size={items.length ? "2" : "3"} weight="bold">
                  {items.length ? "Add more photos" : "Drag & drop photos here"}
                </Text>
                <Text as="div" size="1" color="gray">
                  or <span style={{ color: "var(--accent-11)", fontWeight: 600 }}>browse files</span>{" "}
                  · JPEG, PNG, WebP, GIF, AVIF · max {formatBytes(maxFileBytes)} each
                </Text>
                {!items.length && (
                  <Text as="div" size="1" color="gray" mt="1">
                    iPhone HEIC photos must be exported as JPEG first.
                  </Text>
                )}
              </Box>
            </div>

            {items.length > 0 && (
              <>
                <Box className="gup-summary">
                  <Flex justify="between" align="center" mb="1" gap="2" wrap="wrap">
                    <Text size="2" weight="medium">
                      {activeCount > 0
                        ? `Uploading… ${settled} of ${items.length} done`
                        : `${doneCount} of ${items.length} uploaded`}
                    </Text>
                    <Flex gap="2" align="center">
                      {failedCount > 0 && (
                        <Badge color="red" variant="soft">
                          {failedCount} failed
                        </Badge>
                      )}
                      {duplicateCount > 0 && (
                        <Badge color="orange" variant="soft">
                          {duplicateCount} duplicate
                        </Badge>
                      )}
                    </Flex>
                  </Flex>
                  <Progress
                    value={overall * 100}
                    size="2"
                    color={activeCount ? undefined : failedCount ? "red" : "green"}
                  />
                  {activeCount > 0 && (
                    <Text as="div" size="1" color="gray" mt="1">
                      Large photos take a few seconds each to process. You can close this window and
                      keep working; uploads continue in the background while this tab stays open.
                    </Text>
                  )}
                </Box>

                <div className="gup-list">
                  {items.map((it) => {
                    const [color, label] = STATUS_BADGE[it.status];
                    return (
                      <div key={it.key} className="gup-row">
                        <span className="gup-icon">{statusIcon(it)}</span>
                        <Box style={{ flex: 1, minWidth: 0 }}>
                          <Flex align="center" gap="2">
                            <Text size="2" truncate style={{ flex: 1, minWidth: 0 }}>
                              {it.file.name}
                            </Text>
                            <Text size="1" color="gray" style={{ flexShrink: 0 }}>
                              {formatBytes(it.file.size)}
                            </Text>
                          </Flex>
                          {(it.status === "uploading" || it.status === "processing") && (
                            <Progress
                              mt="1"
                              size="1"
                              value={it.status === "processing" ? undefined : it.progress * 100}
                              color={it.status === "processing" ? "amber" : undefined}
                            />
                          )}
                          {it.message && (
                            <Text
                              as="div"
                              size="1"
                              mt="1"
                              color={it.status === "duplicate" ? "orange" : "red"}
                            >
                              {it.message}
                            </Text>
                          )}
                        </Box>
                        <Flex align="center" gap="1" style={{ flexShrink: 0 }}>
                          {it.status === "error" && (
                            <Button size="1" variant="soft" onClick={() => retry(it)}>
                              <FaRedo /> Retry
                            </Button>
                          )}
                          {it.status === "duplicate" && (
                            <Button size="1" variant="soft" color="orange" onClick={() => retry(it, true)}>
                              Upload anyway
                            </Button>
                          )}
                          {!["error", "duplicate"].includes(it.status) && (
                            <Badge color={color} variant="soft">
                              {it.status === "uploading" ? `${Math.round(it.progress * 100)}%` : label}
                            </Badge>
                          )}
                          {(!ACTIVE.includes(it.status) || it.status === "queued") && (
                            <IconButton
                              size="1"
                              variant="ghost"
                              color="gray"
                              onClick={() => remove(it)}
                              aria-label="Remove"
                            >
                              <FaTimes />
                            </IconButton>
                          )}
                        </Flex>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          <Flex className="gup-footer" justify="between" align="center" gap="2" wrap="wrap">
            <Flex gap="2">
              {count("error") > 0 && (
                <Button variant="soft" onClick={retryAllFailed}>
                  <FaRedo /> Retry failed
                </Button>
              )}
              {settled > 0 && (
                <Button variant="soft" color="gray" onClick={clearFinished}>
                  Clear finished
                </Button>
              )}
            </Flex>
            <Flex gap="2">
              <Button variant="soft" onClick={chooseFiles}>
                Browse files
              </Button>
              <Button onClick={close}>{activeCount > 0 ? "Continue in background" : "Done"}</Button>
            </Flex>
          </Flex>
        </div>
      </div>

      {/* ================= BACKGROUND PROGRESS CARD ================= */}
      {!open && items.length > 0 && (
        <div className="gup-toast">
          <Flex justify="between" align="center" gap="2" mb="2">
            <Text size="2" weight="bold">
              {activeCount > 0
                ? `Uploading photos… ${settled}/${items.length}`
                : failedCount > 0
                  ? `${doneCount} uploaded · ${failedCount} failed`
                  : `${doneCount} photo${doneCount === 1 ? "" : "s"} uploaded`}
            </Text>
            <Flex gap="1" align="center">
              <Button size="1" variant="soft" onClick={() => onOpenChange?.(true)}>
                View
              </Button>
              {activeCount === 0 && (
                <IconButton
                  size="1"
                  variant="ghost"
                  color="gray"
                  aria-label="Dismiss"
                  onClick={() => commit(() => [])}
                >
                  <FaTimes />
                </IconButton>
              )}
            </Flex>
          </Flex>
          <Progress
            value={overall * 100}
            size="1"
            color={activeCount ? undefined : failedCount ? "red" : "green"}
          />
        </div>
      )}

      <style jsx global>{`
        .gup-overlay {
          position: fixed;
          inset: 0;
          z-index: 1000;
          background: rgba(0, 0, 0, 0.45);
          align-items: center;
          justify-content: center;
          padding: 16px;
        }
        .gup-modal {
          width: min(720px, 100%);
          max-height: min(86vh, 820px);
          display: flex;
          flex-direction: column;
          background: var(--color-panel-solid, #fff);
          border-radius: 14px;
          box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
          overflow: hidden;
        }
        .gup-header {
          padding: 16px 20px 12px;
          border-bottom: 1px solid var(--gray-4);
        }
        .gup-body {
          flex: 1;
          min-height: 0;
          overflow-y: auto;
          padding: 16px 20px;
        }
        .gup-footer {
          padding: 12px 20px;
          border-top: 1px solid var(--gray-4);
          background: var(--gray-2);
        }
        .gup-drop {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 10px;
          text-align: center;
          padding: 44px 16px;
          border: 2px dashed var(--gray-7);
          border-radius: 12px;
          background: var(--gray-2);
          cursor: pointer;
          transition: background 0.15s, border-color 0.15s;
        }
        .gup-drop.compact {
          flex-direction: row;
          justify-content: flex-start;
          text-align: left;
          padding: 12px 16px;
          gap: 14px;
        }
        .gup-drop:hover,
        .gup-drop.over {
          border-color: var(--accent-9);
          background: var(--accent-2);
        }
        .gup-summary {
          margin: 16px 0 10px;
        }
        .gup-list {
          border: 1px solid var(--gray-4);
          border-radius: 10px;
        }
        .gup-row {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 8px 12px;
          border-bottom: 1px solid var(--gray-3);
        }
        .gup-row:last-child {
          border-bottom: none;
        }
        .gup-icon {
          display: flex;
          flex-shrink: 0;
          font-size: 16px;
        }
        .gup-toast {
          position: fixed;
          right: 20px;
          bottom: 20px;
          z-index: 900;
          width: min(330px, calc(100vw - 40px));
          background: var(--color-panel-solid, #fff);
          border: 1px solid var(--gray-5);
          border-radius: 12px;
          box-shadow: 0 10px 30px rgba(0, 0, 0, 0.18);
          padding: 12px 14px;
        }
      `}</style>
    </>
  );
}

