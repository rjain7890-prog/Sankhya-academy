import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { AccessMode } from '../types/models';
import { db, handleFirestoreError, OperationType } from './firebase';

export const MAX_PDF_BYTES = 5 * 1024 * 1024; // 5 MB
export const PDF_CHUNK_CHAR_SIZE = 320_000; // ~240 KB raw bytes per chunk, well below 1 MB Firestore limit
export const MAX_PDF_CHUNKS = 25;

export function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function validatePdfFile(file: File): string | null {
  const isPdfMime = file.type === 'application/pdf';
  const isPdfExt = file.name.toLowerCase().endsWith('.pdf');
  if (!isPdfMime && !isPdfExt) {
    return 'Sirf PDF file (.pdf) upload kar sakte hain.';
  }
  if (file.size === 0) {
    return 'Selected PDF file khali hai.';
  }
  if (file.size > MAX_PDF_BYTES) {
    return `PDF size 5 MB se kam hona chahiye (selected: ${formatFileSize(file.size)}). Bade PDF ke liye Google Drive link niche paste karein.`;
  }
  return null;
}

export function sanitizePdfFileName(name: string): string {
  const cleaned = name.trim().replace(/[^\w.\-\s()]/g, '_').slice(0, 160);
  return cleaned || 'study-note.pdf';
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const blockSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += blockSize) {
    const slice = bytes.subarray(i, i + blockSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function fileToPdfChunks(file: File): Promise<{
  fileName: string;
  sizeBytes: number;
  chunks: string[];
}> {
  const buffer = await file.arrayBuffer();
  const base64 = arrayBufferToBase64(buffer);
  const chunks: string[] = [];
  for (let i = 0; i < base64.length; i += PDF_CHUNK_CHAR_SIZE) {
    chunks.push(base64.slice(i, i + PDF_CHUNK_CHAR_SIZE));
  }
  if (chunks.length > MAX_PDF_CHUNKS) {
    throw new Error('PDF exceeds maximum chunk limit (5 MB).');
  }
  return {
    fileName: sanitizePdfFileName(file.name),
    sizeBytes: file.size,
    chunks,
  };
}

export async function deleteNotePdfChunks(noteId: string): Promise<void> {
  const path = `noteContents/${noteId}/pdfChunks`;
  try {
    const snap = await getDocs(collection(db, 'noteContents', noteId, 'pdfChunks'));
    if (snap.empty) return;
    // Commit in batches of 100 to stay well within Firestore batch limits
    const docs = snap.docs;
    for (let i = 0; i < docs.length; i += 100) {
      const batch = writeBatch(db);
      for (const d of docs.slice(i, i + 100)) {
        batch.delete(d.ref);
      }
      await batch.commit();
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function uploadNotePdfChunks(
  noteId: string,
  accessMode: AccessMode,
  chunks: string[],
  onProgress?: (current: number, total: number) => void,
  isReplacingExisting = true
): Promise<void> {
  const path = `noteContents/${noteId}/pdfChunks`;
  try {
    if (isReplacingExisting) {
      await deleteNotePdfChunks(noteId);
    }
    // Write chunks in small batches so each request stays well under payload limits
    const batchSize = 2;
    for (let i = 0; i < chunks.length; i += batchSize) {
      const batch = writeBatch(db);
      const slice = chunks.slice(i, i + batchSize);
      slice.forEach((data, offset) => {
        const index = i + offset;
        const chunkRef = doc(db, 'noteContents', noteId, 'pdfChunks', `chunk-${index}`);
        batch.set(chunkRef, {
          noteId,
          accessMode,
          index,
          data,
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
      onProgress?.(Math.min(i + slice.length, chunks.length), chunks.length);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function syncNotePdfChunksAccessMode(
  noteId: string,
  accessMode: AccessMode
): Promise<void> {
  const path = `noteContents/${noteId}/pdfChunks`;
  try {
    const snap = await getDocs(collection(db, 'noteContents', noteId, 'pdfChunks'));
    if (snap.empty) return;
    const docs = snap.docs.filter((d) => d.data().accessMode !== accessMode);
    if (docs.length === 0) return;
    for (let i = 0; i < docs.length; i += 20) {
      const batch = writeBatch(db);
      for (const d of docs.slice(i, i + 20)) {
        batch.update(d.ref, {
          accessMode,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function downloadNotePdfData(
  noteId: string,
  accessMode: AccessMode,
  chunkCount?: number
): Promise<{ bytes: Uint8Array; base64: string }> {
  const path = `noteContents/${noteId}/pdfChunks`;
  try {
    let chunkTexts: string[] = [];

    // Primary path: direct getDoc per deterministic chunk ID (avoids list rule mismatch & composite index)
    if (chunkCount && chunkCount > 0) {
      const count = Math.min(chunkCount, MAX_PDF_CHUNKS);
      const reads = await Promise.all(
        Array.from({ length: count }, (_, idx) =>
          getDoc(doc(db, 'noteContents', noteId, 'pdfChunks', `chunk-${idx}`))
        )
      );
      const missing = reads.some((snap) => !snap.exists());
      if (!missing) {
        chunkTexts = reads.map((snap) => String(snap.data()?.data || ''));
      }
    }

    // Fallback path: query explicitly scoped by accessMode (satisfies Firestore security rules) and sort in JS
    if (chunkTexts.length === 0) {
      const q = query(
        collection(db, 'noteContents', noteId, 'pdfChunks'),
        where('accessMode', '==', accessMode)
      );
      const snap = await getDocs(q);
      if (snap.empty) {
        throw new Error('PDF file not found.');
      }
      chunkTexts = snap.docs
        .map((d) => ({
          index: Number(d.data().index ?? 0),
          data: String(d.data().data || ''),
        }))
        .sort((a, b) => a.index - b.index)
        .map((item) => item.data);
    }

    const base64 = chunkTexts.join('').replace(/\s+/g, '');
    if (!base64) {
      throw new Error('PDF file is empty.');
    }
    return { bytes: base64ToUint8Array(base64), base64 };
  } catch (err) {
    if (err instanceof Error && (err.message === 'PDF file not found.' || err.message === 'PDF file is empty.')) {
      throw err;
    }
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function downloadNotePdfBytes(
  noteId: string,
  accessMode: AccessMode,
  chunkCount?: number
): Promise<Uint8Array> {
  const { bytes } = await downloadNotePdfData(noteId, accessMode, chunkCount);
  return bytes;
}

export async function downloadNotePdfBlob(
  noteId: string,
  accessMode: AccessMode,
  chunkCount?: number
): Promise<Blob> {
  const bytes = await downloadNotePdfBytes(noteId, accessMode, chunkCount);
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  return new Blob([buffer], { type: 'application/pdf' });
}
