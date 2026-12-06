# Dokumentasi API Integrasi RateHub — WebPKL SMKN 1 Kawali (v1)

Dokumen ini menjelaskan spesifikasi API backend **RateHub** untuk pembacaan konfigurasi rating dan pengiriman data rating dari aplikasi eksternal **WebPKL SMKN 1 Kawali (Laravel)**.

> **Penting (Arsitektur Keamanan):**
> Pengiriman rating (`POST /api/v1/ratings`) **wajib dilakukan dari backend Laravel** (server-to-server), **bukan** langsung dari browser/JavaScript widget.
> - Identitas pengguna (`name` dan `class`) harus diambil oleh backend Laravel dari **session pengguna Laravel yang sudah terautentikasi**, bukan dipercaya dari input bebas browser/DevTools.
> - `RATEHUB_WEBPKL_API_SECRET` hanya boleh disimpan di server Laravel dan server RateHub, tidak boleh masuk ke JavaScript frontend maupun Blade template.

---

## 1. Daftar Endpoint

Ganti `<RATEHUB_BASE_URL>` dengan domain HTTPS produksi RateHub (mis. `https://ratehub.example.sch.id`).

| Endpoint | Method | Akses | Fungsi |
| :--- | :--- | :--- | :--- |
| `<RATEHUB_BASE_URL>/api/v1/config` | `GET` | Publik (CORS terkontrol) | Mengambil konfigurasi rating aktif untuk widget/frontend |
| `<RATEHUB_BASE_URL>/api/v1/ratings` | `POST` | Server-to-Server (HMAC-SHA256) | Mengirim dan menyimpan data rating tervalidasi ke RateHub |

---

## 2. Pembacaan Konfigurasi (`GET /api/v1/config`)

### Request

- **Method:** `GET`
- **Query opsional:** `?source=webpkl`
- **Body:** Tidak ada

### Contoh Response Berhasil (`200 OK`)

```json
{
  "success": true,
  "message": "Konfigurasi rating berhasil dimuat",
  "data": {
    "apiVersion": "v1",
    "configId": "f3b9b24e-3e0d-4c87-9d72-4c2f74b2b111",
    "updatedAt": "2026-12-06T08:00:00.000Z",
    "isActive": true,
    "question": {
      "title": "Bagaimana pengalaman kamu di Tata Riksa K-One?",
      "description": null
    },
    "rating": {
      "type": "stars",
      "scale": 5,
      "required": true,
      "categories": [
        {
          "key": "website_appearance_rating",
          "label": "Tampilan Web",
          "scale": 5,
          "required": true
        },
        {
          "key": "website_performance_rating",
          "label": "Performa Web",
          "scale": 5,
          "required": true
        }
      ]
    },
    "identity": {
      "collectName": true,
      "collectClass": true
    },
    "comment": {
      "enabled": true,
      "required": false
    },
    "popup": {
      "enabled": true,
      "title": "Bagikan Penilaian Anda",
      "description": "Luangkan beberapa detik untuk menilai pengalaman menggunakan WebPKL.",
      "position": "bottom-right",
      "delay": 3,
      "frequency": "once_per_user",
      "submitLabel": "Kirim Rating",
      "successMessage": "Terima kasih! Penilaian Anda berhasil dikirim."
    },
    "appearance": {
      "theme": "system",
      "accentColor": "#18181b",
      "borderRadius": "rounded"
    }
  }
}
```

### Contoh Response Gagal (Konfigurasi Nonaktif — `403 Forbidden`)

```json
{
  "success": false,
  "message": "Konfigurasi rating tidak aktif",
  "error": {
    "code": "RATING_DISABLED"
  }
}
```

---

## 3. Pengiriman Rating (`POST /api/v1/ratings`)

### Header Wajib

| Header | Format | Keterangan |
| :--- | :--- | :--- |
| `Content-Type` | `application/json` | Wajib bertipe JSON (maksimal ukuran body `16 KB`) |
| `Accept` | `application/json` | Format respons JSON |
| `X-RateHub-Source` | `webpkl` | Harus sama dengan field `source` di body |
| `X-RateHub-Timestamp` | Unix seconds (integer string) | Contoh: `"1765000000"`. Toleransi maksimal ±300 detik (5 menit) |
| `X-RateHub-Nonce` | String acak `16–128` karakter (`A-Za-z0-9_-`) | Unik per request untuk mencegah replay attack |
| `X-RateHub-Signature` | Lowercase hex `64` karakter | HMAC-SHA256 dari string kanonis |

### Rumus Signature HMAC-SHA256

```text
canonical_payload = "{timestamp}.{nonce}.{raw_json_body}"
signature = hash_hmac("sha256", canonical_payload, RATEHUB_WEBPKL_API_SECRET)
```

> **Catatan:** `{raw_json_body}` harus sama persis dengan byte string JSON yang dikirim di body HTTP (jangan melakukan re-encode JSON setelah menghitung signature).

### Format Request Body (`JSON`)

```json
{
  "source": "webpkl",
  "name": "Ahmad Fauzan",
  "class": "XII RPL 1",
  "website_appearance_rating": 5,
  "website_performance_rating": 4,
  "comment": "Aplikasi WebPKL sangat membantu pelaporan kegiatan."
}
```

**Aturan Validasi Payload di Server RateHub:**
- `source`: Wajib bernilai `"webpkl"`.
- `website_appearance_rating`: Wajib bilangan bulat (`integer`) rentang `1..5`.
- `website_performance_rating`: Wajib bilangan bulat (`integer`) rentang `1..5`.
- `name`: Wajib (`2–100` karakter) jika `collect_name = true`. Opsional/`null` jika `collect_name = false`.
- `class`: Wajib (`1–60` karakter) jika `collect_class = true`. Opsional/`null` jika `collect_class = false`.
- `comment`:
  - Jika `enable_comment = false`: kolom komentar ditolak bila berisi teks (izinkan tidak dikirim/`null`).
  - Jika `enable_comment = true` dan `require_comment = true`: wajib diisi (`1–1000` karakter).
  - Jika `enable_comment = true` dan `require_comment = false`: boleh kosong/`null` atau maksimal `1000` karakter.
- `id`, `created_at`, `rating` (rata-rata gabungan), dan `config_snapshot` dibuat sepenuhnya oleh server/database dan tidak dapat ditentukan lewat payload.

### Contoh Response Berhasil (`201 Created`)

```json
{
  "success": true,
  "message": "Rating berhasil dikirim",
  "data": {
    "id": "8e443188-f2a1-4b5b-9f07-2a0e19532b18"
  }
}
```

### Contoh Response Gagal Validasi (`422 Unprocessable Entity`)

```json
{
  "success": false,
  "message": "Data rating tidak memenuhi ketentuan validasi.",
  "error": {
    "code": "VALIDATION_ERROR",
    "fields": {
      "website_appearance_rating": "Rating Tampilan Web harus berada dalam rentang 1 sampai 5."
    }
  }
}
```

---

## 4. Daftar Kode Error & HTTP Status

| HTTP Status | `error.code` | Penyebab |
| :--- | :--- | :--- |
| `400` | `INVALID_CONTENT_TYPE`, `PAYLOAD_TOO_LARGE`, `INVALID_BODY`, `INVALID_JSON` | Header `Content-Type` bukan JSON, body kosong, JSON invalid, atau ukuran > 16 KB |
| `401` | `UNAUTHORIZED`, `INVALID_TIMESTAMP`, `EXPIRED_TIMESTAMP`, `INVALID_NONCE`, `INVALID_SIGNATURE`, `REPLAY_DETECTED` | Header HMAC tidak lengkap/salah, timestamp melewati 5 menit, signature tidak cocok, atau nonce sudah pernah dipakai |
| `403` | `INVALID_SOURCE`, `SOURCE_MISMATCH`, `RATING_DISABLED`, `POPUP_DISABLED` | Sumber bukan `webpkl`, header/body source berbeda, konfigurasi nonaktif, atau popup dinonaktifkan |
| `404` | `CONFIG_NOT_FOUND` | Konfigurasi rating belum pernah disimpan di RateHub |
| `422` | `VALIDATION_ERROR` | Nilai `rating`, `name`, `class`, atau `comment` tidak lolos aturan konfigurasi aktif |
| `429` | `RATE_LIMIT_EXCEEDED` | Melebihi batas permintaan per menit (cek header `Retry-After`) |
| `500` | `SERVER_MISCONFIGURED`, `SERVER_ERROR` | Kesalahan konfigurasi environment server atau gangguan koneksi database |

---

## 5. Pengaturan Environment Variable

### Di Server RateHub (`.env.local` / Environment Production)

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...

# Buat secret acak minimal 32 byte hex (contoh: openssl rand -hex 32)
RATEHUB_WEBPKL_API_SECRET=ganti_dengan_secret_acak_64_karakter_hex
RATEHUB_WEBPKL_API_SECRET_PREVIOUS=

# Origin WebPKL untuk CORS (opsional saat dipakai widget browser di Tahap 6)
RATEHUB_ALLOWED_ORIGINS=https://webpkl.smkn1kawali.sch.id
```

### Di Server WebPKL Laravel (`.env`)

```env
RATEHUB_BASE_URL=https://ratehub.example.sch.id
RATEHUB_SOURCE=webpkl
RATEHUB_API_SECRET=ganti_dengan_secret_acak_64_karakter_hex_yang_sama
```

Daftarkan di `config/services.php` Laravel:

```php
'ratehub' => [
    'base_url' => rtrim((string) env('RATEHUB_BASE_URL', ''), '/'),
    'source' => env('RATEHUB_SOURCE', 'webpkl'),
    'api_secret' => env('RATEHUB_API_SECRET'),
],
```

---

## 6. Contoh Implementasi Backend Laravel

### Service Client (`app/Services/RateHubClient.php`)

```php
<?php

namespace App\Services;

use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class RateHubClient
{
    public function submitRating(
        ?string $userName,
        ?string $userClass,
        int $appearanceRating,
        int $performanceRating,
        ?string $comment = null
    ): Response {
        $baseUrl = config('services.ratehub.base_url');
        $source = config('services.ratehub.source', 'webpkl');
        $secret = config('services.ratehub.api_secret');

        if (empty($baseUrl) || empty($secret)) {
            throw new RuntimeException('Konfigurasi integrasi RateHub belum lengkap.');
        }

        $payload = [
            'source' => $source,
            'name' => $userName,
            'class' => $userClass,
            'website_appearance_rating' => $appearanceRating,
            'website_performance_rating' => $performanceRating,
            'comment' => $comment,
        ];

        $rawBody = json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
        $timestamp = (string) time();
        $nonce = bin2hex(random_bytes(16)); // 32 karakter hex
        $canonical = "{$timestamp}.{$nonce}.{$rawBody}";
        $signature = hash_hmac('sha256', $canonical, $secret);

        return Http::timeout(10)
            ->acceptJson()
            ->withHeaders([
                'X-RateHub-Source' => $source,
                'X-RateHub-Timestamp' => $timestamp,
                'X-RateHub-Nonce' => $nonce,
                'X-RateHub-Signature' => $signature,
            ])
            ->withBody($rawBody, 'application/json')
            ->post("{$baseUrl}/api/v1/ratings");
    }
}
```

### Contoh Pemanggilan di Controller Laravel (Menggunakan Session Auth Laravel)

```php
<?php

namespace App\Http\Controllers;

use App\Services\RateHubClient;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FeedbackController extends Controller
{
    public function store(Request $request, RateHubClient $rateHub): JsonResponse
    {
        $validated = $request->validate([
            'website_appearance_rating' => ['required', 'integer', 'min:1', 'max:5'],
            'website_performance_rating' => ['required', 'integer', 'min:1', 'max:5'],
            'comment' => ['nullable', 'string', 'max:1000'],
        ]);

        // Ambil identitas langsung dari session Laravel terautentikasi (JANGAN dari $request->input)
        $user = $request->user();
        $userName = $user?->name;
        $userClass = $user?->kelas ?? $user?->class_name ?? null;

        $response = $rateHub->submitRating(
            userName: $userName,
            userClass: $userClass,
            appearanceRating: (int) $validated['website_appearance_rating'],
            performanceRating: (int) $validated['website_performance_rating'],
            comment: $validated['comment'] ?? null,
        );

        return response()->json(
            $response->json(),
            $response->status()
        );
    }
}
```

---

## 7. Prosedur Rotasi Secret Tanpa Downtime

RateHub mendukung validasi ganda sementara melalui `RATEHUB_WEBPKL_API_SECRET` dan `RATEHUB_WEBPKL_API_SECRET_PREVIOUS`:

1. Buat secret baru (`openssl rand -hex 32`).
2. Di server **RateHub**:
   - Pindahkan nilai lama `RATEHUB_WEBPKL_API_SECRET` ke `RATEHUB_WEBPKL_API_SECRET_PREVIOUS`.
   - Isi `RATEHUB_WEBPKL_API_SECRET` dengan secret baru, lalu restart/redeploy RateHub.
3. Di server **WebPKL Laravel**:
   - Ubah `RATEHUB_API_SECRET` ke secret baru dan clear config cache (`php artisan config:clear` / `php artisan config:cache`).
4. Setelah seluruh instance Laravel memakai secret baru (tunggu > 5 menit sesuai masa berlaku timestamp):
   - Kosongkan `RATEHUB_WEBPKL_API_SECRET_PREVIOUS` di server **RateHub**, lalu restart/redeploy kembali.
