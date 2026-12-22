# Phase Implementation Workflow

Saya ingin mengimplementasikan fase berikut:

**Phase:** `0`
**Name:** `Foundation`
**Execution Task:** `Add lint, typecheck, test runner, env validation, logging, error envelope.`

Ikuti seluruh instruksi dalam `AGENTS.md`, `AI_INSTRUCTIONS.md`, `IMPLEMENTATION_PLAN.md`, dan dokumentasi proyek yang relevan.

Gunakan `docs/03-implementation/PROGRESS.md` sebagai single source of truth untuk seluruh progress implementasi.

## 1. Pre-Implementation Review

Sebelum menulis kode:

1. Baca `AGENTS.md`.
2. Baca `docs/README.md`.
3. Baca `docs/04-ai/AI_INSTRUCTIONS.md`.
4. Baca `docs/03-implementation/IMPLEMENTATION_PLAN.md`.
5. Baca `docs/03-implementation/PROGRESS.md`.
6. Baca seluruh dokumentasi yang relevan dengan fase ini.
7. Periksa kondisi repository menggunakan:
   - `git status`
   - `git branch --show-current`
   - `git log -5 --oneline`
8. Periksa implementasi sebelumnya dan dependency yang sudah tersedia.
9. Identifikasi pekerjaan yang sudah selesai, sedang berlangsung, atau tertunda berdasarkan `PROGRESS.md`.

Pastikan tidak ada pekerjaan sebelumnya yang belum di-commit atau perubahan pengguna yang akan tertimpa.

Jangan mengubah pekerjaan di luar scope fase ini.

### Progress Tracking — Execution Start

Setiap kali prompt ini dijalankan:

1. Buat Execution ID unik dan berurutan, misalnya `EXEC-001`, `EXEC-002`, dan seterusnya.
2. Catat timestamp mulai menggunakan ISO 8601 dengan timezone `+07:00`.
3. Tambahkan execution record baru ke `docs/03-implementation/PROGRESS.md`.
4. Catat:
   - Execution ID.
   - Phase dan nama phase.
   - Target task.
   - Start timestamp.
   - Status: `IN_PROGRESS`.
   - Initial Git branch dan commit hash.
5. Identifikasi checklist pekerjaan yang relevan dengan execution ini.

Jangan menggunakan kembali Execution ID sebelumnya.

Jangan menghapus atau menimpa riwayat execution terdahulu.

## 2. Implementation Planning

Sebelum implementasi, tampilkan rencana yang mencakup:

- Tujuan fase.
- Scope pekerjaan.
- File dan modul yang akan dibuat atau diubah.
- Database changes dan migrations.
- Security considerations.
- Testing requirements.
- Acceptance criteria.
- Potensi risiko teknis.
- Checklist pekerjaan yang akan diselesaikan.

Jangan mengimplementasikan requirement yang belum ditentukan dalam dokumentasi.

Jika menemukan requirement yang ambigu atau bertentangan, hentikan bagian terkait dan tanyakan kepada saya.

Tunggu persetujuan saya sebelum melanjutkan implementasi.

## 3. Implementation

Setelah rencana disetujui:

1. Implementasikan seluruh pekerjaan sesuai scope fase.
2. Ikuti coding conventions dan architecture yang sudah ditentukan.
3. Gunakan migration untuk perubahan database.
4. Terapkan validation, authorization, dan security requirements.
5. Buat automated tests untuk fitur yang diimplementasikan.
6. Jangan mengubah API contract atau business rules tanpa persetujuan.
7. Jangan mengakses atau mengubah production environment.
8. Jangan melakukan operasi destruktif terhadap database.
9. Implementasikan secara bertahap dan jangan mengerjakan fase berikutnya.

### Progress Update

Setiap kali sebuah pekerjaan atau checklist item selesai:

- Perbarui status checklist di `PROGRESS.md`.
- Catat execution ID yang mengerjakannya.
- Catat timestamp penyelesaian.
- Catat file atau modul yang terdampak.

Gunakan status:

- `[ ]` NOT STARTED
- `[~]` IN PROGRESS
- `[x]` COMPLETED
- `[!]` BLOCKED

Jangan menandai pekerjaan selesai sebelum acceptance criteria terpenuhi.

Jika implementasi gagal atau terhenti, pertahankan progress yang sudah valid dan catat pekerjaan yang belum selesai.

## 4. Verification

Setelah implementasi:

Jalankan quality checks berikut menggunakan command yang benar-benar tersedia dalam repository:

1. Unit tests.
2. Integration tests yang relevan.
3. Full test suite jika memungkinkan.
4. Lint.
5. Typecheck.
6. Production build.
7. Periksa hasil migration jika ada.
8. Periksa security implications.
9. Periksa `git diff` dan `git status`.

### Mandatory Quality Check Log

Setiap quality check wajib memiliki timestamp aktual ketika command dijalankan.

Catat hasilnya ke `PROGRESS.md` menggunakan format:

| Check | Command | Started At | Completed At | Result |
|---|---|---|---|---|
| Unit Test | Actual command | ISO 8601 | ISO 8601 | PASS/FAIL |
| Integration Test | Actual command | ISO 8601 | ISO 8601 | PASS/FAIL/NOT RUN |
| Full Test | Actual command | ISO 8601 | ISO 8601 | PASS/FAIL/NOT RUN |
| Lint | Actual command | ISO 8601 | ISO 8601 | PASS/FAIL |
| Typecheck | Actual command | ISO 8601 | ISO 8601 | PASS/FAIL |
| Build | Actual command | ISO 8601 | ISO 8601 | PASS/FAIL |

Ketentuan:

- Jangan mengarang command atau hasil pengujian.
- Gunakan command yang tersedia di `package.json` atau konfigurasi project.
- Jika suatu check tidak dikonfigurasi, catat `NOT APPLICABLE` beserta alasannya.
- Jika suatu check tidak dapat dijalankan, catat `NOT RUN` beserta alasannya.
- Jangan menganggap build berhasil hanya karena tidak ada error pada editor.
- Jangan mengabaikan kegagalan testing.

Jika terdapat kegagalan, perbaiki masalah yang masih berada dalam scope fase ini dan ulangi verification.

Simpan riwayat kegagalan dan hasil pengujian ulang. Jangan menghapus hasil sebelumnya.

## 5. Documentation Update

Periksa apakah implementasi mengubah atau menambahkan:

- Architecture.
- Database schema.
- API contract.
- Security behavior.
- Business rules.
- Development instructions.

Jika ada perubahan terhadap keputusan yang sudah disetujui, minta persetujuan saya sebelum memperbarui spesifikasi.

Perbarui dokumentasi yang relevan setelah perubahan disetujui.

Perbarui juga `docs/03-implementation/PROGRESS.md` dengan:

- Checklist terbaru.
- Execution history.
- Quality check results.
- Changed files.
- Blockers.
- Remaining tasks.
- Next recommended action.

Jangan mengubah riwayat execution sebelumnya.

## 6. Git Commit — Mandatory Approval

Setiap fase yang berhasil diselesaikan harus menghasilkan Git commit setelah mendapat persetujuan saya.

Sebelum membuat commit:

1. Periksa `git status`.
2. Periksa seluruh `git diff`.
3. Pastikan tidak ada file sensitif:
   - `.env`
   - `.env.*`
   - credentials
   - API keys
   - private keys
   - secrets
   - local database dumps
4. Pastikan tidak ada perubahan pengguna yang tidak berkaitan.
5. Stage hanya file yang termasuk dalam scope fase ini.
6. Jangan menggunakan `git add .` atau `git add -A` secara membabi buta.

Gunakan Conventional Commits.

Contoh:
- `feat: implement project foundation`
- `feat: configure local supabase infrastructure`
- `feat: implement authentication`
- `fix: resolve database migration issue`
- `test: add authentication integration tests`
- `docs: update local development guide`

Jika terdapat perubahan yang membutuhkan beberapa commit, buat commit terpisah dengan pesan yang sesuai.

Sebelum menjalankan `git commit`, tampilkan:

- Commit message.
- Daftar file yang akan di-commit.
- Ringkasan perubahan.
- Quality check status.

Minta persetujuan saya sebelum membuat commit.

Jangan mengubah konfigurasi SSH, meminta password/passphrase, atau menyimpan credential di repository. Jika SSH Agent tidak tersedia dan dibutuhkan, hentikan proses commit dan laporkan masalahnya.

Setelah commit berhasil, verifikasi dengan:

- `git status`
- `git log -1 --oneline`

Jangan mengklaim commit berhasil jika Git belum mengonfirmasikannya.

## 7. Final Progress Update

Sebelum menyelesaikan execution:

1. Catat actual end timestamp menggunakan ISO 8601 dengan timezone `+07:00`.
2. Perbarui status execution.
3. Perbarui checklist.
4. Simpan seluruh quality check results.
5. Simpan commit hash jika sudah berhasil commit.
6. Catat known issues dan remaining tasks.
7. Tentukan next recommended action.

Gunakan execution status:

- `COMPLETED`: Seluruh scope execution selesai dan required quality checks berhasil.
- `PARTIAL`: Sebagian pekerjaan selesai, tetapi masih ada pekerjaan atau quality checks yang tertunda.
- `BLOCKED`: Pekerjaan tidak dapat dilanjutkan karena blocker atau membutuhkan keputusan pengguna.

Status phase dan status execution harus dibedakan.

Satu phase dapat memiliki beberapa execution ID. Jangan menandai phase selesai hanya karena satu execution berhasil.

## 8. Final Report

Setelah execution selesai, berikan laporan:

### 1. Execution Summary
- Execution ID.
- Phase dan nama phase.
- Target task.
- Start timestamp.
- End timestamp.
- Execution status.

### 2. Implementation Summary
- Ringkasan implementasi.
- Fitur yang berhasil dibuat.
- File yang dibuat atau diubah.
- Database changes dan migrations.

### 3. Verification Results

| Check | Command | Result | Timestamp |
|---|---|---|---|
| Unit Test | ... | ... | ... |
| Integration Test | ... | ... | ... |
| Full Test | ... | ... | ... |
| Lint | ... | ... | ... |
| Typecheck | ... | ... | ... |
| Build | ... | ... | ... |

### 4. Documentation Updates
- Dokumentasi yang diperbarui.
- Progress tracker yang diperbarui.

### 5. Git Information
- Commit hash.
- Commit message.
- Git status.

### 6. Acceptance Criteria
- Daftar acceptance criteria.
- Status masing-masing.
- Bukti atau penjelasan singkat.

### 7. Outstanding Work
- Known issues.
- Blockers.
- Remaining tasks.
- Next recommended execution.

### 8. Progress Tracker Confirmation
Pastikan `docs/03-implementation/PROGRESS.md` sudah diperbarui dan mencerminkan kondisi repository yang sebenarnya.

Jangan mulai fase berikutnya sebelum saya menyetujuinya.

---

**FINAL RULES**

- Progress tracker wajib diperbarui pada setiap eksekusi prompt.
- Timestamp harus aktual, bukan estimasi.
- Test, lint, typecheck, dan build tidak boleh dilewati tanpa alasan yang tercatat.
- Jangan memalsukan hasil verification.
- Jangan menghapus execution history.
- Jangan menandai task atau phase selesai tanpa memenuhi acceptance criteria.
- Jangan melakukan Git commit tanpa persetujuan eksplisit.
- Jangan mengerjakan fase berikutnya secara otomatis.

Konsistensi, traceability, correctness, dan maintainability lebih penting daripada kecepatan implementasi.