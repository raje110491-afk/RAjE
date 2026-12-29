/** Upload size limit. The page (claude.ai artifact build) stores a file over 32 MiB as base64 parts of 3 MB, so it
 *  takes up to 500 MB per file and 500 MB per upload (all picked files together; owner, 29.12.2026); the Supabase build keeps 50 MB (bucket
 *  file_size_limit, supabase/migrations init.sql, and cloudflare/worker.js MAX_UPLOAD). */
export const UPLOAD_MAX_MB = import.meta.env.VITE_BACKEND === 'artifact' ? 500 : 50;
export const UPLOAD_MAX_BYTES = UPLOAD_MAX_MB * 1024 * 1024;
/** All files picked for one upload together. */
export const UPLOAD_TOTAL_MB = 500;
export const UPLOAD_TOTAL_BYTES = UPLOAD_TOTAL_MB * 1024 * 1024;
