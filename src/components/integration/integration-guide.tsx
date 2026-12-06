"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Code2,
  Globe,
  Info,
  KeyRound,
  Layers,
  Server,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { CodeBlock } from "@/components/integration/code-block";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

interface IntegrationGuideProps {
  initialOrigin: string;
}

type BackendFramework = "laravel" | "nodejs" | "php";

export function IntegrationGuide({ initialOrigin }: IntegrationGuideProps) {
  const [ratehubDomain, setRatehubDomain] = useState(initialOrigin);
  const [clientId, setClientId] = useState("webpkl");
  const [submitEndpoint, setSubmitEndpoint] = useState("/api/ratehub/rating");
  const [includeUserIdAttr, setIncludeUserIdAttr] = useState(true);
  const [activeFramework, setActiveFramework] =
    useState<BackendFramework>("laravel");

  const normalizedBaseUrl =
    ratehubDomain.trim().replace(/\/+$/, "") || "https://DOMAIN-RATEHUB";
  const normalizedClient = clientId.trim() || "webpkl";
  const normalizedSubmitUrl = submitEndpoint.trim() || "/api/ratehub/rating";

  const widgetScriptSnippet = includeUserIdAttr
    ? `<script
  src="${normalizedBaseUrl}/widget.js"
  data-client="${normalizedClient}"
  data-submit-url="${normalizedSubmitUrl}"
  data-user-id="{{ auth()->id() }}"
  defer
></script>`
    : `<script
  src="${normalizedBaseUrl}/widget.js"
  data-client="${normalizedClient}"
  data-submit-url="${normalizedSubmitUrl}"
  defer
></script>`;

  const apiHeadersSummary = `Content-Type: application/json
X-RateHub-Source: ${normalizedClient}
X-RateHub-Timestamp: <unix_timestamp_detik>
X-RateHub-Nonce: <string_acak_unik_16_128_karakter>
X-RateHub-Signature: hash_hmac("sha256", "{timestamp}.{nonce}.{raw_json_body}", RATEHUB_API_SECRET)`;

  const laravelEnvSnippet = `RATEHUB_API_URL=${normalizedBaseUrl}
RATEHUB_API_SECRET=ganti_dengan_RATEHUB_WEBPKL_API_SECRET
RATEHUB_CLIENT_ID=${normalizedClient}`;

  const laravelCodeSnippet = `// routes/web.php (hanya untuk pengguna yang sudah login)
Route::middleware(['auth'])->post('/api/ratehub/rating', [RateHubController::class, 'store']);

// app/Http/Controllers/RateHubController.php
<?php

namespace App\\Http\\Controllers;

use Illuminate\\Http\\JsonResponse;
use Illuminate\\Http\\Request;
use Illuminate\\Support\\Facades\\Http;

class RateHubController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'website_appearance_rating' => ['required', 'integer', 'min:1', 'max:5'],
            'website_performance_rating' => ['required', 'integer', 'min:1', 'max:5'],
            'comment' => ['nullable', 'string', 'max:1000'],
        ]);

        // Ambil identitas dari session pengguna terautentikasi di Laravel (JANGAN dari request browser)
        $user = $request->user();
        $source = env('RATEHUB_CLIENT_ID', '${normalizedClient}');
        $secret = env('RATEHUB_API_SECRET');
        $baseUrl = rtrim((string) env('RATEHUB_API_URL'), '/');

        $payload = [
            'source' => $source,
            'name' => $user?->name,
            'class' => $user?->kelas?->name_kelas ?? $user?->kelas?->kelas ?? null,
            'website_appearance_rating' => (int) $validated['website_appearance_rating'],
            'website_performance_rating' => (int) $validated['website_performance_rating'],
            'comment' => $validated['comment'] ?? null,
        ];

        $rawBody = json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
        $timestamp = (string) time();
        $nonce = bin2hex(random_bytes(16));
        $canonical = "{$timestamp}.{$nonce}.{$rawBody}";
        $signature = hash_hmac('sha256', $canonical, $secret);

        $response = Http::timeout(10)
            ->acceptJson()
            ->withHeaders([
                'X-RateHub-Source' => $source,
                'X-RateHub-Timestamp' => $timestamp,
                'X-RateHub-Nonce' => $nonce,
                'X-RateHub-Signature' => $signature,
            ])
            ->withBody($rawBody, 'application/json')
            ->post("{$baseUrl}/api/v1/ratings");

        return response()->json($response->json(), $response->status());
    }
}`;

  const nodeCodeSnippet = `import crypto from "node:crypto";
import express from "express";

const app = express();
app.use(express.json());

// Endpoint backend klien (dilindungi middleware session / auth internal)
app.post("/api/ratehub/rating", requireAuthMiddleware, async (req, res) => {
  const {
    website_appearance_rating,
    website_performance_rating,
    comment,
  } = req.body ?? {};
  const user = req.user; // Diambil dari session server terautentikasi

  const baseUrl = process.env.RATEHUB_API_URL.replace(/\\/+$/, "");
  const source = process.env.RATEHUB_CLIENT_ID || "${normalizedClient}";
  const secret = process.env.RATEHUB_API_SECRET;

  const rawBody = JSON.stringify({
    source,
    name: user.name,
    class: user.className ?? null,
    website_appearance_rating: Number(website_appearance_rating),
    website_performance_rating: Number(website_performance_rating),
    comment: comment ?? null,
  });

  const timestamp = String(Math.floor(Date.now() / 1000));
  const nonce = crypto.randomBytes(16).toString("hex");
  const canonical = \`\${timestamp}.\${nonce}.\${rawBody}\`;
  const signature = crypto
    .createHmac("sha256", secret)
    .update(canonical, "utf8")
    .digest("hex");

  const upstream = await fetch(\`\${baseUrl}/api/v1/ratings\`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-RateHub-Source": source,
      "X-RateHub-Timestamp": timestamp,
      "X-RateHub-Nonce": nonce,
      "X-RateHub-Signature": signature,
    },
    body: rawBody,
  });

  const data = await upstream.json();
  return res.status(upstream.status).json(data);
});`;

  const phpNativeCodeSnippet = `<?php
session_start();
header('Content-Type: application/json');

// Pastikan pengguna sudah login pada session aplikasi klien
if (empty($_SESSION['user']['name'])) {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Unauthorized']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true);
$baseUrl = rtrim(getenv('RATEHUB_API_URL') ?: '${normalizedBaseUrl}', '/');
$source = getenv('RATEHUB_CLIENT_ID') ?: '${normalizedClient}';
$secret = getenv('RATEHUB_API_SECRET') ?: '';

$payload = [
    'source' => $source,
    'name' => $_SESSION['user']['name'],
    'class' => $_SESSION['user']['class'] ?? null,
    'website_appearance_rating' => (int) ($input['website_appearance_rating'] ?? 0),
    'website_performance_rating' => (int) ($input['website_performance_rating'] ?? 0),
    'comment' => $input['comment'] ?? null,
];

$rawBody = json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
$timestamp = (string) time();
$nonce = bin2hex(random_bytes(16));
$canonical = $timestamp . '.' . $nonce . '.' . $rawBody;
$signature = hash_hmac('sha256', $canonical, $secret);

$ch = curl_init($baseUrl . '/api/v1/ratings');
curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT => 10,
    CURLOPT_POSTFIELDS => $rawBody,
    CURLOPT_HTTPHEADER => [
        'Content-Type: application/json',
        'X-RateHub-Source: ' . $source,
        'X-RateHub-Timestamp: ' . $timestamp,
        'X-RateHub-Nonce: ' . $nonce,
        'X-RateHub-Signature: ' . $signature,
    ],
]);

$responseBody = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE) ?: 500;
curl_close($ch);

http_response_code($httpCode);
echo $responseBody ?: json_encode(['success' => false, 'message' => 'Upstream error']);`;

  const authFlowSteps = [
    {
      step: "1",
      title: "Widget Memuat Konfigurasi",
      detail:
        "Browser memuat widget.js dan memanggil GET /api/v1/config untuk menampilkan judul, skala, komentar, tema, dan posisi popup.",
    },
    {
      step: "2",
      title: "Pengguna Mengisi Rating",
      detail:
        "Pengguna memberi bintang 1–5 untuk Tampilan Web & Performa Web serta komentar opsional (tanpa input bebas nama atau kelas).",
    },
    {
      step: "3",
      title: "Kirim ke Backend Aplikasi Klien",
      detail:
        "Widget mengirim POST ke endpoint backend aplikasi klien (terproteksi session & CSRF), bukan langsung ke RateHub.",
    },
    {
      step: "4",
      title: "Backend Menandatangani & Meneruskan",
      detail:
        "Backend klien mengambil nama & kelas dari session login sendiri, menandatangani payload HMAC-SHA256, lalu meneruskan ke POST /api/v1/ratings.",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-medium">
              <Globe className="size-4 text-muted-foreground" />
              <span>A. Informasi API RateHub</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Parameter dasar untuk membaca konfigurasi dan mengirim rating dari
              aplikasi klien.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="space-y-2 rounded-lg border border-border bg-muted/30 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Base URL API</span>
                <code className="truncate font-mono text-foreground">
                  {normalizedBaseUrl}/api/v1
                </code>
              </div>
              <Separator />
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Baca Konfigurasi</span>
                <div className="flex items-center gap-1.5">
                  <Badge variant="outline" className="font-mono text-[10px]">
                    GET
                  </Badge>
                  <code className="font-mono text-foreground">
                    /api/v1/config
                  </code>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Kirim Rating</span>
                <div className="flex items-center gap-1.5">
                  <Badge variant="outline" className="font-mono text-[10px]">
                    POST
                  </Badge>
                  <code className="font-mono text-foreground">
                    /api/v1/ratings
                  </code>
                </div>
              </div>
            </div>

            <CodeBlock
              title="Header Autentikasi Wajib (POST /api/v1/ratings)"
              language="HTTP"
              code={apiHeadersSummary}
            />

            <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/40 p-3 text-muted-foreground">
              <KeyRound className="mt-0.5 size-3.5 shrink-0 text-foreground" />
              <p className="leading-relaxed">
                Gunakan HTTPS di produksi. Signature memakai HMAC-SHA256 atas
                string{" "}
                <code className="rounded bg-background px-1 py-0.5 font-mono text-[11px] text-foreground">
                  {"{timestamp}.{nonce}.{raw_body}"}
                </code>{" "}
                dengan toleransi waktu ±300 detik dan proteksi anti-replay.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-medium">
              <Code2 className="size-4 text-muted-foreground" />
              <span>B. Widget Installation</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Widget JavaScript mandiri (vanilla JS + Shadow DOM) tanpa
              ketergantungan framework.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="guide-domain" className="text-xs">
                  Domain RateHub
                </Label>
                <Input
                  id="guide-domain"
                  value={ratehubDomain}
                  onChange={(event) => setRatehubDomain(event.target.value)}
                  placeholder="https://ratehub.domain.sch.id"
                  className="font-mono text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="guide-client" className="text-xs">
                  Client Identifier
                </Label>
                <Input
                  id="guide-client"
                  value={clientId}
                  onChange={(event) => setClientId(event.target.value)}
                  placeholder="webpkl"
                  className="font-mono text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="guide-submit-url" className="text-xs">
                  Endpoint Backend Klien
                </Label>
                <Input
                  id="guide-submit-url"
                  value={submitEndpoint}
                  onChange={(event) => setSubmitEndpoint(event.target.value)}
                  placeholder="/api/ratehub/rating"
                  className="font-mono text-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2 text-xs">
              <span className="text-muted-foreground">
                Sertakan atribut{" "}
                <code className="font-mono text-foreground">data-user-id</code>{" "}
                untuk frekuensi <span className="font-medium text-foreground">sekali per pengguna</span>
              </span>
              <Button
                type="button"
                variant={includeUserIdAttr ? "default" : "outline"}
                size="xs"
                onClick={() => setIncludeUserIdAttr((prev) => !prev)}
              >
                {includeUserIdAttr ? "Aktif" : "Nonaktif"}
              </Button>
            </div>

            <CodeBlock
              title="Script Tag Siap Pasang"
              language="HTML"
              code={widgetScriptSnippet}
            />

            <p className="text-xs leading-relaxed text-muted-foreground">
              Kompatibel dengan Laravel Blade, React / Next.js, Vue, WordPress,
              maupun HTML statis. Pastikan origin aplikasi klien terdaftar di{" "}
              <code className="rounded bg-muted px-1 py-0.5 font-mono text-[11px] text-foreground">
                RATEHUB_ALLOWED_ORIGINS
              </code>{" "}
              pada server RateHub agar pembacaan konfigurasi diizinkan CORS.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2 text-base font-medium">
              <Server className="size-4 text-muted-foreground" />
              <span>C. Panduan Integrasi Backend</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Contoh endpoint perantara di sisi server klien untuk
              menandatangani dan meneruskan rating ke RateHub.
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "laravel", label: "Laravel" },
                { id: "nodejs", label: "Node.js / Express" },
                { id: "php", label: "PHP Native" },
              ] as const
            ).map((tab) => (
              <Button
                key={tab.id}
                type="button"
                variant={activeFramework === tab.id ? "default" : "outline"}
                size="xs"
                onClick={() => setActiveFramework(tab.id)}
              >
                {tab.label}
              </Button>
            ))}
          </div>
        </CardHeader>

        <CardContent className="space-y-4 pt-4">
          <div className="flex items-start gap-2.5 rounded-lg border border-border bg-muted/40 px-3.5 py-2.5 text-xs text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-foreground" />
            <p className="leading-relaxed">
              <span className="font-medium text-foreground">
                Keamanan Secret:
              </span>{" "}
              API secret hanya boleh disimpan di file{" "}
              <code className="rounded bg-background px-1 py-0.5 font-mono text-[11px] text-foreground">
                .env
              </code>{" "}
              backend aplikasi klien. Jangan pernah memasukkan{" "}
              <code className="rounded bg-background px-1 py-0.5 font-mono text-[11px] text-foreground">
                RATEHUB_API_SECRET
              </code>{" "}
              ke HTML, Blade JavaScript, atau kode frontend.
            </p>
          </div>

          {activeFramework === "laravel" ? (
            <div className="space-y-3">
              <CodeBlock
                title="Environment Laravel (.env)"
                language="env"
                code={laravelEnvSnippet}
              />
              <CodeBlock
                title="Route & Controller Laravel (dengan Auth & CSRF)"
                language="php"
                code={laravelCodeSnippet}
              />
            </div>
          ) : activeFramework === "nodejs" ? (
            <CodeBlock
              title="Middleware & Route Express (Node.js)"
              language="javascript"
              code={nodeCodeSnippet}
            />
          ) : (
            <CodeBlock
              title="Endpoint Backend PHP Native"
              language="php"
              code={phpNativeCodeSnippet}
            />
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-medium">
              <Layers className="size-4 text-muted-foreground" />
              <span>D. Panduan Identitas Pengguna</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Alur pemisahan tanggung jawab antara widget browser, backend klien,
              dan server RateHub.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              {authFlowSteps.map((item) => (
                <div
                  key={item.step}
                  className="rounded-lg border border-border bg-muted/20 p-3"
                >
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="tabular-nums">
                      Langkah {item.step}
                    </Badge>
                    <p className="text-xs font-medium text-foreground">
                      {item.title}
                    </p>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
              <Info className="mt-0.5 size-3.5 shrink-0 text-foreground" />
              <p className="leading-relaxed">
                RateHub tidak membaca session login aplikasi klien secara
                langsung dan tidak menyediakan input bebas nama/kelas di widget.
                Identitas pengguna selalu berasal dari session terverifikasi
                milik backend aplikasi klien.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-medium">
              <Terminal className="size-4 text-muted-foreground" />
              <span>E. Panduan Instalasi &amp; Troubleshooting</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Aturan penempatan script dan pemeriksaan cepat apabila terjadi
              kendala.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="space-y-1.5 rounded-lg border border-border p-3">
              <p className="font-medium text-foreground">
                Penempatan pada Aplikasi Login (Contoh Blade)
              </p>
              <p className="leading-relaxed text-muted-foreground">
                Pasang script tag hanya di layout area pengguna terautentikasi
                (mis. dibungkus{" "}
                <code className="rounded bg-muted px-1 py-0.5 font-mono text-[11px] text-foreground">
                  @auth ... @endauth
                </code>
                ), dan jangan tampilkan di halaman login atau landing page
                publik.
              </p>
            </div>

            <div className="space-y-1.5 rounded-lg border border-border p-3">
              <div className="flex items-center gap-1.5 font-medium text-foreground">
                <AlertTriangle className="size-3.5 text-muted-foreground" />
                <span>Troubleshooting Cepat</span>
              </div>
              <ul className="list-disc space-y-1 pl-4 leading-relaxed text-muted-foreground">
                <li>
                  Popup tidak tampil: pastikan status konfigurasi &amp; popup
                  aktif di halaman Konfigurasi Rating serta origin klien ada di{" "}
                  <code className="font-mono text-foreground">
                    RATEHUB_ALLOWED_ORIGINS
                  </code>
                  .
                </li>
                <li>
                  Error 401 Signature/Timestamp: periksa kecocokan{" "}
                  <code className="font-mono text-foreground">
                    RATEHUB_API_SECRET
                  </code>{" "}
                  dan sinkronisasi jam server (NTP).
                </li>
                <li>
                  Error 422 Validasi: pastikan identitas wajib dan aturan
                  komentar mengikuti konfigurasi aktif RateHub.
                </li>
              </ul>
            </div>

            <Button variant="outline" size="sm" asChild className="w-full">
              <Link href="/dashboard/configuration">
                <span>Buka Konfigurasi Rating</span>
                <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
