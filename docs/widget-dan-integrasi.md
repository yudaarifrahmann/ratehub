# Panduan Pemasangan Widget & Integrasi Klien RateHub

Dokumen ini melengkapi [Dokumentasi API Integrasi](api-integrasi-webpkl.md) dengan panduan pemasangan widget JavaScript mandiri (`public/widget.js`) pada aplikasi eksternal (Laravel/Blade, React/Next.js, Vue, WordPress, atau HTML biasa).

> **Pemisahan Tanggung Jawab:**
> Widget JavaScript **hanya menampilkan antarmuka popup** dan mengambil konfigurasi tampilan/aturan dari RateHub. Pengambilan identitas pengguna (`name`, `class`) serta pengiriman data ke `POST /api/v1/ratings` **wajib dilakukan oleh backend aplikasi klien** yang sudah terautentikasi.

---

## 1. Script Tag Pemasangan Widget

Pasang tag berikut pada halaman/layout aplikasi klien (disarankan hanya pada area pengguna yang sudah login apabila memakai sistem autentikasi):

```html
<script
  src="https://DOMAIN-RATEHUB/widget.js"
  data-client="webpkl"
  data-submit-url="/api/ratehub/rating"
  data-user-id="USER_ID_TERAUTENTIKASI"
  defer
></script>
```

### Atribut yang Didukung

| Atribut | Wajib | Keterangan |
| :--- | :--- | :--- |
| `src` | Ya | URL file `widget.js` milik domain RateHub |
| `data-client` | Opsional | Identifier sumber integrasi (default: `webpkl`) |
| `data-submit-url` | Ya* | Endpoint internal backend aplikasi klien yang meneruskan rating ke RateHub (*kecuali memakai `window.RateHubWidgetConfig.onSubmit`) |
| `data-user-id` | Opsional | Identifier pengguna dari backend klien (hanya untuk kontrol frekuensi `once_per_user`, bukan bukti autentikasi server) |
| `data-csrf-token` | Opsional | Override token CSRF jika halaman tidak memakai `<meta name="csrf-token" content="...">` |
| `data-api-base` | Opsional | Override base URL RateHub apabila `widget.js` dimuat lewat proxy/mirror |

---

## 2. Konfigurasi Environment Backend Klien (Contoh Laravel)

Simpan secret **hanya di `.env` server klien**, jangan pernah menulisnya di Blade, HTML, atau JavaScript browser:

```env
RATEHUB_API_URL=https://DOMAIN-RATEHUB
RATEHUB_API_SECRET=nilai_yang_sama_dengan_RATEHUB_WEBPKL_API_SECRET
RATEHUB_CLIENT_ID=webpkl
```

Di server **RateHub**, pastikan origin aplikasi klien ditambahkan pada `RATEHUB_ALLOWED_ORIGINS`:

```env
RATEHUB_ALLOWED_ORIGINS=https://DOMAIN-APLIKASI-KLIEN
```

---

## 3. Endpoint Internal Backend Klien & Alur Autentikasi

Aplikasi klien membuat satu endpoint internal (misal `POST /api/ratehub/rating`) yang dilindungi middleware autentikasi dan proteksi CSRF:

1. **Widget memuat konfigurasi**: `widget.js` memanggil `GET https://DOMAIN-RATEHUB/api/v1/config?source=webpkl`. Jika konfigurasi nonaktif/tidak tersedia, popup tidak ditampilkan.
2. **Pengguna mengisi popup**: Pengguna memberi bintang 3D 1–5 untuk **Tampilan Web** dan **Performa Web** serta mengisi komentar jika diaktifkan. Widget tidak menyediakan input bebas nama/kelas.
3. **Browser mengirim ke backend klien**: `widget.js` mengirim `POST` ke `data-submit-url` (`credentials: "same-origin"`, header `X-CSRF-TOKEN` otomatis dibaca dari `<meta name="csrf-token">`) berisi `{ source, configId, website_appearance_rating, website_performance_rating, comment }`.
4. **Backend klien memverifikasi & meneruskan**:
   - Memeriksa session login pengguna.
   - Mengambil `name` dan `class` dari database/session internal klien.
   - Membentuk header `X-RateHub-Source`, `X-RateHub-Timestamp`, `X-RateHub-Nonce`, dan `X-RateHub-Signature` (HMAC-SHA256 atas `"{timestamp}.{nonce}.{raw_json_body}"`).
   - Mengirim `POST` ke `https://DOMAIN-RATEHUB/api/v1/ratings`.
5. **RateHub memvalidasi & menyimpan**: RateHub memverifikasi HMAC + anti-replay, memvalidasi payload terhadap konfigurasi aktif, lalu menyimpan rating beserta `config_snapshot`.
6. **Widget menampilkan pesan sukses**: Hanya setelah backend mengonfirmasi penyimpanan berhasil, widget menampilkan pesan sukses dan mencatat status frekuensi di browser sesuai konfigurasi.

---

## 4. Lokasi Pemasangan pada Blade (Aplikasi dengan Login)

Untuk aplikasi Laravel Blade yang memiliki halaman publik/login dan area siswa terautentikasi, bungkus pemanggilan script hanya di dalam blok pengguna terautentikasi yang menjadi target (misalnya `@auth` dan pengecekan role yang sesuai):

```blade
@auth
    @if (auth()->user()->role === 'siswa')
        <script
            src="{{ rtrim(config('services.ratehub.base_url'), '/') }}/widget.js"
            data-client="{{ config('services.ratehub.source', 'webpkl') }}"
            data-submit-url="{{ route('ratehub.rating.store') }}"
            data-user-id="{{ auth()->id() }}"
            defer
        ></script>
    @endif
@endauth
```

Dengan penempatan seperti ini:
- Halaman login dan halaman publik tidak memuat widget.
- Pengguna yang belum login tidak memicu popup.
- Identitas pengguna (`name` dan `class`) tidak diambil dari atribut HTML, melainkan dibaca ulang oleh controller backend Laravel dari `auth()->user()`.

---

## 5. Cara Mengubah Konfigurasi melalui Dashboard RateHub

Seluruh perubahan tampilan dan aturan rating dilakukan melalui menu **Konfigurasi Rating** (`/dashboard/configuration`) di dashboard admin RateHub:
- Judul, deskripsi, jenis penilaian (`stars` / `numeric`), skala (`5` / `10`), kewajiban identitas & komentar, posisi popup, delay, frekuensi, teks tombol, pesan sukses, tema, warna aksen, dan bentuk sudut.
- Setelah tombol **Simpan Perubahan** ditekan, `widget.js` otomatis mengambil konfigurasi terbaru dari `GET /api/v1/config` pada kunjungan berikutnya tanpa perlu mengubah kode di aplikasi klien.

---

## 6. Troubleshooting

- **Popup tidak muncul sama sekali:**
  - Pastikan konfigurasi di `/dashboard/configuration` sudah pernah disimpan, `Status Konfigurasi = Aktif`, dan `Status Popup = Aktif`.
  - Periksa tab Network browser untuk `GET /api/v1/config`: pastikan origin domain aplikasi klien sudah dimasukkan ke `RATEHUB_ALLOWED_ORIGINS` di RateHub.
  - Periksa pengaturan frekuensi (`once_per_session` atau `once_per_user`): coba buka jendela Private/Incognito atau hapus `sessionStorage`/`localStorage` browser saat pengujian.
- **Gagal mengirim rating (401 / 403):**
  - Pastikan `RATEHUB_API_SECRET` di server klien sama persis dengan `RATEHUB_WEBPKL_API_SECRET` di RateHub.
  - Pastikan jam server aplikasi klien dan server RateHub tersinkron (toleransi timestamp ±300 detik).
  - Pastikan string body JSON yang ditandatangani HMAC sama persis dengan body HTTP yang dikirim.
- **Gagal validasi (422):**
  - Periksa apakah konfigurasi di RateHub mewajibkan `name`, `class`, atau `comment`, lalu pastikan controller backend klien mengirimkan field tersebut dari data pengguna terautentikasi.
- **Error CSRF di Laravel (419):**
  - Pastikan `<meta name="csrf-token" content="{{ csrf_token() }}">` tersedia di `<head>` layout Blade atau kirimkan token via atribut `data-csrf-token`.
