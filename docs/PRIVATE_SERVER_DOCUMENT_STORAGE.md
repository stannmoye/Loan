# Private server-side document storage

## Decision

All customer and application documents are stored on the Loan application server's own private filesystem. The platform must not upload customer documents to S3, Google Drive, Dropbox or another third-party object-storage product.

## Required filesystem layout

- Configure an absolute `DOCUMENT_STORAGE_ROOT` outside the repository, web root, static asset directories and deployment image.
- Use a dedicated persistent volume mounted at that path. Container writable layers and temporary deployment disks are not durable storage.
- Separate incomplete uploads (staging) from finalized immutable documents.
- Derive object paths only from validated server-generated customer/application/request/submission identifiers. Never use the original filename as a filesystem path.
- Set restrictive directory/file permissions so only the API service account and approved backup/scanning processes can read documents.
- Never expose the storage root through Nginx, a static file server, directory listing or a public URL.

## Upload and download

- Browser uploads travel to the authenticated Loan API over HTTPS; the API validates customer ownership and the pending document request before accepting bytes.
- Enforce a 10 MB HTTP body limit at the API route and independently compare actual received bytes with the authorized size. Allow only PDF, JPEG and PNG and verify file signatures; do not trust the browser MIME type. The current API parser buffers at most one 10 MB document per request; a future streaming implementation should replace this bounded buffer if upload concurrency or file-size limits increase.
- Calculate SHA-256 from the decrypted server-side bytes during finalization; the same digest is rechecked after decryption before every download.
- Write to a uniquely named staging file using exclusive creation. Finalize atomically into a server-generated immutable object key only after upload validation. Repeated identical PUT bytes are idempotent; different bytes cannot replace an existing staged or finalized object.
- Downloads pass through the API after customer/staff authorization and scan/review checks. Never return a filesystem path or public static URL.
- Responses use `Cache-Control: no-store`, safe content disposition and `X-Content-Type-Options: nosniff`.

## Encryption, scanning and operations

- Every document object is additionally encrypted by the API with AES-256-GCM before it is written to the filesystem. The binary envelope stores a magic/version marker, a fresh 96-bit nonce, the authentication tag and ciphertext; the server-generated storage key is authenticated as additional data to prevent cross-document substitution. Plaintext is exposed only in memory for checksum validation/API response or a short-lived 0600 scanner temp file in the private temporary directory. The supplied Compose example mounts `/tmp` as tmpfs; non-Docker deployments must set `TMPDIR` to a private tmpfs-backed path.
- Generate a dedicated random 32-byte key once with `openssl rand -hex 32`, then store it as `DOCUMENT_ENCRYPTION_KEY_HEX` in the deployment secret manager. Never reuse profile/form keys or commit the value. Losing the key makes existing documents unreadable; rotation requires an offline, verified re-encryption of every active and quarantined object before switching keys. Back up the key separately under controlled recovery procedures.
- The mounted volume must also use host-level encryption as defense in depth. The API-to-client connection must use TLS.
- The server integration invokes a local ClamAV command (`DOCUMENT_SCANNER_COMMAND`, default `clamscan`). It reports clean/infected/unavailable. Unavailable is not clean and blocks acceptance/download; install ClamAV and keep its virus database current on the same host.
- Schedule `npm run jobs:expire-document-uploads` and staging-file cleanup. Apply a documented retention policy to finalized documents and their audit metadata.
- Back up the private volume using encrypted backups with restricted access. Test restore and ensure restored files match stored SHA-256 checksums.
- Monitor free space, inode exhaustion, write failures, backup age, restore tests and scan backlog. Fail closed when capacity or storage health is unsafe.
- Never log document bytes, access tokens, signed grants, encryption keys or sensitive filenames.

## Deployment gate

The filesystem adapter and authenticated API endpoints are implemented. Upload-grant creation and `/ready` return 503 until `DOCUMENT_STORAGE_ROOT`, the mounted volume, the 100 MB free-space reserve and a valid `DOCUMENT_ENCRYPTION_KEY_HEX` are available. Document review/download remains blocked unless ClamAV reports a clean scan. Production collection must remain disabled until the configured path is a persistent encrypted mounted volume, API-only access is enforced, TLS is enabled, the scanner database is current, backups are encrypted and a restore test succeeds. A local directory inside an ephemeral container is not acceptable production storage.


## API container deployment example

- Build the API image with `docker build -f Dockerfile.api -t loan-platform-api .`.
- Review `deploy/docker-compose.api.example.yml`; it keeps the API bound to loopback so a separately managed TLS reverse proxy can terminate HTTPS.
- The example creates dedicated persistent volumes for customer documents and the ClamAV signature database. Docker named volumes are **not automatically encrypted**. Place Docker's volume data on encrypted host storage (or replace the named document volume with an encrypted host bind mount) before handling real customer files.
- Set database and CORS values through the deployment secret/environment manager. Configure customer identity issuer/audience/public key and form encryption key only after the identity provider and key custody process are approved.
- Install the example entries from `deploy/loan-document-operations.cron.example` in the host crontab after changing `/opt/loan` to the deployment path. This runs upload expiry/staging cleanup every ten minutes and refreshes ClamAV signatures daily.
- The production image sets `DOCUMENT_STORAGE_REQUIRE_MOUNT=true`, requires `DOCUMENT_ENCRYPTION_KEY_HEX`, and reserves at least 100 MB (`DOCUMENT_STORAGE_MIN_FREE_BYTES`). The API `/ready` endpoint returns 503 unless `DOCUMENT_STORAGE_ROOT` is an exact mount point with sufficient writable capacity and the local ClamAV engine/database can scan a harmless probe. Compose health checks use `/ready`, so a missing volume or unavailable scanner prevents the container from becoming healthy. Do not weaken this guard in production.
- After restoring the encrypted volume and the separate document key, run `npm run jobs:verify-document-storage` in development or `node dist/jobs/verify-document-storage.js` in production. It verifies every uploaded object and malware quarantine object against its stored MIME type, size and SHA-256 metadata, prints aggregate counts only and exits non-zero on missing/corrupt data.
- Before release, perform a restore exercise from encrypted backup and retain the integrity job output as evidence. Keep quarantined malware-positive files private and subject to an approved security-retention policy.
