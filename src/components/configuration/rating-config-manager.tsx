"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Info,
  Loader2,
  Palette,
  RotateCcw,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  UserCheck,
  MessageSquare,
} from "lucide-react";
import { cn } from "cn";
import { saveRatingConfig } from "@/app/actions/rating-config";
import { ConfigLivePreview } from "@/components/configuration/config-live-preview";
import { ErrorState } from "@/components/shared/error-state";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { formatJakartaDateTime } from "@/lib/format/date";
import {
  ACCENT_COLOR_PRESETS,
  APPEARANCE_RADIUS_OPTIONS,
  APPEARANCE_THEME_OPTIONS,
  POPUP_DELAY_OPTIONS,
  POPUP_FREQUENCY_OPTIONS,
  POPUP_POSITION_OPTIONS,
  RATING_SCALE_OPTIONS,
  RATING_TYPE_OPTIONS,
  areRatingConfigsEqual,
  extractFormValues,
  validateRatingConfigInput,
  type RatingConfigFieldErrors,
} from "@/lib/rating-config/schema";
import type { DataResult } from "@/lib/supabase/ratings";
import type {
  AppearanceRadius,
  AppearanceTheme,
  PopupDelay,
  PopupFrequency,
  PopupPosition,
  RatingConfigFormValues,
  RatingConfigRecord,
  RatingScale,
  RatingType,
} from "@/lib/supabase/types";

interface RatingConfigManagerProps {
  result: DataResult<{ config: RatingConfigRecord | null }>;
}

export function RatingConfigManager({ result }: RatingConfigManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const initialRecord = result.ok ? result.data.config : null;

  const [savedRecord, setSavedRecord] = useState<RatingConfigRecord | null>(
    initialRecord
  );
  const [formValues, setFormValues] = useState<RatingConfigFormValues>(() =>
    extractFormValues(initialRecord)
  );
  const [fieldErrors, setFieldErrors] = useState<RatingConfigFieldErrors>({});
  const [saveFeedback, setSaveFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  if (!result.ok) {
    return (
      <ErrorState
        title="Gagal memuat konfigurasi rating"
        description={result.errorMessage}
      />
    );
  }

  const baselineValues = extractFormValues(savedRecord);
  const hasSavedConfig = Boolean(savedRecord);
  const isDirty = !areRatingConfigsEqual(formValues, baselineValues);
  const canSave = !hasSavedConfig || isDirty;

  function updateField<K extends keyof RatingConfigFormValues>(
    key: K,
    value: RatingConfigFormValues[K]
  ) {
    setSaveFeedback(null);
    setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
    setFormValues((prev) => ({ ...prev, [key]: value }));
  }

  function handleResetChanges() {
    setFormValues(extractFormValues(savedRecord));
    setFieldErrors({});
    setSaveFeedback(null);
  }

  function handleSave() {
    setSaveFeedback(null);

    const clientCheck = validateRatingConfigInput(formValues);
    if (!clientCheck.ok) {
      setFieldErrors(clientCheck.fieldErrors);
      setSaveFeedback({
        type: "error",
        message: clientCheck.message,
      });
      return;
    }

    setFieldErrors({});

    startTransition(async () => {
      const response = await saveRatingConfig(clientCheck.data);

      if (!response.ok || !response.config) {
        if (response.fieldErrors) {
          setFieldErrors(response.fieldErrors);
        }
        setSaveFeedback({
          type: "error",
          message: response.message,
        });
        return;
      }

      setSavedRecord(response.config);
      setFormValues(extractFormValues(response.config));
      setFieldErrors({});
      setSaveFeedback({
        type: "success",
        message: response.message,
      });
      router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {!savedRecord ? (
            <>
              <Badge variant="outline" className="font-normal">
                Default Belum Disimpan
              </Badge>
              <span className="text-muted-foreground">
                Belum ada konfigurasi tersimpan di database. Nilai di bawah
                adalah default awal yang siap Anda sesuaikan dan simpan.
              </span>
            </>
          ) : isDirty ? (
            <>
              <Badge variant="secondary" className="font-medium">
                Perubahan Belum Disimpan
              </Badge>
              <span className="text-muted-foreground">
                Klik Simpan Perubahan untuk menerapkan konfigurasi ke database.
              </span>
            </>
          ) : (
            <>
              <Badge variant="outline" className="font-normal">
                Tersimpan
              </Badge>
              <span className="text-muted-foreground">
                Diperbarui:{" "}
                <span className="font-medium text-foreground">
                  {formatJakartaDateTime(savedRecord.updated_at)}
                </span>
              </span>
            </>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {isDirty ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleResetChanges}
              disabled={isPending}
            >
              <RotateCcw className="size-3.5" />
              <span>Batalkan</span>
            </Button>
          ) : null}

          <Button
            type="button"
            size="sm"
            onClick={handleSave}
            disabled={isPending || !canSave}
          >
            {isPending ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                <span>Menyimpan...</span>
              </>
            ) : (
              <>
                <Save className="size-3.5" />
                <span>Simpan Perubahan</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {saveFeedback ? (
        <div
          role={saveFeedback.type === "error" ? "alert" : "status"}
          className={cn(
            "flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-xs leading-relaxed",
            saveFeedback.type === "error"
              ? "border-destructive/30 bg-destructive/10 text-destructive"
              : "border-border bg-muted/50 text-foreground"
          )}
        >
          {saveFeedback.type === "error" ? (
            <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
          ) : (
            <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" />
          )}
          <span>{saveFeedback.message}</span>
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-12">
        <div className="space-y-5 xl:col-span-7">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base font-medium">
                <SlidersHorizontal className="size-4 text-muted-foreground" />
                <span>A. Pengaturan Utama</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Atur status aktif, judul pertanyaan, dan format skala penilaian.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-muted/30 px-3.5 py-3">
                <div className="space-y-0.5">
                  <Label
                    htmlFor="config-is-active"
                    className="text-sm font-medium"
                  >
                    Status Konfigurasi
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Tentukan apakah form rating ini aktif digunakan.
                  </p>
                </div>
                <Switch
                  id="config-is-active"
                  checked={formValues.is_active}
                  onCheckedChange={(checked) =>
                    updateField("is_active", checked)
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="config-name" className="text-xs font-medium">
                  Nama Internal Konfigurasi
                </Label>
                <Input
                  id="config-name"
                  value={formValues.name}
                  onChange={(event) => updateField("name", event.target.value)}
                  placeholder="Contoh: WebPKL SMKN 1 Kawali"
                  aria-invalid={Boolean(fieldErrors.name)}
                />
                {fieldErrors.name ? (
                  <p className="text-xs text-destructive">{fieldErrors.name}</p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="question-title"
                  className="text-xs font-medium"
                >
                  Judul Pertanyaan Rating
                </Label>
                <Input
                  id="question-title"
                  value={formValues.question_title}
                  onChange={(event) =>
                    updateField("question_title", event.target.value)
                  }
                  placeholder="Bagaimana pengalaman kamu di Tata Riksa K-One?"
                  aria-invalid={Boolean(fieldErrors.question_title)}
                />
                {fieldErrors.question_title ? (
                  <p className="text-xs text-destructive">
                    {fieldErrors.question_title}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="question-description"
                  className="text-xs font-medium"
                >
                  Deskripsi Pertanyaan{" "}
                  <span className="font-normal text-muted-foreground">
                    (Opsional)
                  </span>
                </Label>
                <Textarea
                  id="question-description"
                  value={formValues.question_description ?? ""}
                  onChange={(event) =>
                    updateField("question_description", event.target.value)
                  }
                  placeholder="Tambahkan penjelasan singkat untuk pengguna..."
                  rows={2}
                  aria-invalid={Boolean(fieldErrors.question_description)}
                />
                {fieldErrors.question_description ? (
                  <p className="text-xs text-destructive">
                    {fieldErrors.question_description}
                  </p>
                ) : null}
              </div>

              <Separator />

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="rating-type" className="text-xs font-medium">
                    Jenis Penilaian
                  </Label>
                  <Select
                    value={formValues.rating_type}
                    onValueChange={(value) => {
                      const nextType = value as RatingType;
                      setSaveFeedback(null);
                      setFieldErrors((prev) => ({
                        ...prev,
                        rating_type: undefined,
                        rating_scale: undefined,
                      }));
                      setFormValues((prev) => ({
                        ...prev,
                        rating_type: nextType,
                        rating_scale: nextType === "stars" ? 5 : prev.rating_scale,
                      }));
                    }}
                  >
                    <SelectTrigger id="rating-type" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {RATING_TYPE_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="rating-scale" className="text-xs font-medium">
                    Skala Nilai
                  </Label>
                  {formValues.rating_type === "stars" ? (
                    <div className="flex h-8 items-center justify-between rounded-lg border border-border bg-muted/40 px-2.5 text-xs text-muted-foreground">
                      <span>Skala 1–5 Bintang</span>
                      <Badge variant="outline" className="text-[10px]">
                        Tetap
                      </Badge>
                    </div>
                  ) : (
                    <Select
                      value={String(formValues.rating_scale)}
                      onValueChange={(value) =>
                        updateField(
                          "rating_scale",
                          (Number(value) === 10 ? 10 : 5) as RatingScale
                        )
                      }
                    >
                      <SelectTrigger id="rating-scale" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {RATING_SCALE_OPTIONS.map((option) => (
                          <SelectItem
                            key={option.value}
                            value={String(option.value)}
                          >
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base font-medium">
                <UserCheck className="size-4 text-muted-foreground" />
                <span>B. Pengaturan Identitas Pengguna</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Tentukan identitas yang wajib dikirim oleh aplikasi terintegrasi
                ketika pengguna memberi rating.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between gap-4 rounded-lg border border-border px-3.5 py-3">
                <div className="space-y-0.5">
                  <Label htmlFor="collect-name" className="text-sm font-medium">
                    Wajibkan Nama Pengguna
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Nama pengguna harus dikirim oleh aplikasi sumber (WebPKL).
                  </p>
                </div>
                <Switch
                  id="collect-name"
                  checked={formValues.collect_name}
                  onCheckedChange={(checked) =>
                    updateField("collect_name", checked)
                  }
                />
              </div>

              <div className="flex items-center justify-between gap-4 rounded-lg border border-border px-3.5 py-3">
                <div className="space-y-0.5">
                  <Label
                    htmlFor="collect-class"
                    className="text-sm font-medium"
                  >
                    Wajibkan Kelas
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Kelas pengguna harus tersedia dalam payload aplikasi sumber.
                  </p>
                </div>
                <Switch
                  id="collect-class"
                  checked={formValues.collect_class}
                  onCheckedChange={(checked) =>
                    updateField("collect_class", checked)
                  }
                />
              </div>

              <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2.5 text-xs text-muted-foreground">
                <Info className="mt-0.5 size-3.5 shrink-0 text-foreground" />
                <p className="leading-relaxed">
                  Nama dan kelas berasal langsung dari sesi aplikasi
                  terintegrasi (bukan diketik bebas di widget) dan tetap akan
                  divalidasi oleh backend pada Tahap 5.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base font-medium">
                <MessageSquare className="size-4 text-muted-foreground" />
                <span>C. Pengaturan Komentar &amp; D. Nilai Rating</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Atur ketersediaan komentar serta kebijakan validasi nilai rating.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between gap-4 rounded-lg border border-border px-3.5 py-3">
                <div className="space-y-0.5">
                  <Label
                    htmlFor="enable-comment"
                    className="text-sm font-medium"
                  >
                    Aktifkan Kolom Komentar
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Menampilkan area komentar pada form rating widget.
                  </p>
                </div>
                <Switch
                  id="enable-comment"
                  checked={formValues.enable_comment}
                  onCheckedChange={(checked) => {
                    setSaveFeedback(null);
                    setFormValues((prev) => ({
                      ...prev,
                      enable_comment: checked,
                      require_comment: checked ? prev.require_comment : false,
                    }));
                  }}
                />
              </div>

              <div className="flex items-center justify-between gap-4 rounded-lg border border-border px-3.5 py-3">
                <div className="space-y-0.5">
                  <Label
                    htmlFor="require-comment"
                    className={cn(
                      "text-sm font-medium",
                      !formValues.enable_comment && "text-muted-foreground"
                    )}
                  >
                    Wajibkan Komentar
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Jika aktif, pengiriman tanpa komentar akan ditolak oleh
                    backend.
                  </p>
                </div>
                <Switch
                  id="require-comment"
                  disabled={!formValues.enable_comment}
                  checked={
                    formValues.enable_comment && formValues.require_comment
                  }
                  onCheckedChange={(checked) =>
                    updateField("require_comment", checked)
                  }
                />
              </div>

              <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-muted/30 px-3.5 py-3">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0 text-foreground" />
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium text-foreground">
                      Nilai Rating Wajib Diisi (1–
                      {formValues.rating_type === "stars"
                        ? 5
                        : formValues.rating_scale}
                      )
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Harus berupa angka valid dalam rentang skala yang dipilih;
                      validasi akhir tetap ditegakkan di backend pada Tahap 5.
                    </p>
                  </div>
                </div>
                <Badge variant="secondary" className="shrink-0 font-normal">
                  Wajib
                </Badge>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base font-medium">
                <Sparkles className="size-4 text-muted-foreground" />
                <span>E. Pengaturan Tampilan Popup</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Atur kemunculan popup rating, posisi layar, jeda waktu, serta
                teks aksi.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-muted/30 px-3.5 py-3">
                <div className="space-y-0.5">
                  <Label
                    htmlFor="popup-enabled"
                    className="text-sm font-medium"
                  >
                    Status Popup
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Aktifkan untuk menampilkan popup rating otomatis pada
                    website terintegrasi.
                  </p>
                </div>
                <Switch
                  id="popup-enabled"
                  checked={formValues.popup_enabled}
                  onCheckedChange={(checked) =>
                    updateField("popup_enabled", checked)
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="popup-title" className="text-xs font-medium">
                  Judul Popup
                </Label>
                <Input
                  id="popup-title"
                  value={formValues.popup_title}
                  onChange={(event) =>
                    updateField("popup_title", event.target.value)
                  }
                  placeholder="Bagikan Penilaian Anda"
                  aria-invalid={Boolean(fieldErrors.popup_title)}
                />
                {fieldErrors.popup_title ? (
                  <p className="text-xs text-destructive">
                    {fieldErrors.popup_title}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="popup-description"
                  className="text-xs font-medium"
                >
                  Deskripsi Popup{" "}
                  <span className="font-normal text-muted-foreground">
                    (Opsional)
                  </span>
                </Label>
                <Textarea
                  id="popup-description"
                  value={formValues.popup_description ?? ""}
                  onChange={(event) =>
                    updateField("popup_description", event.target.value)
                  }
                  placeholder="Deskripsi singkat di bagian atas popup..."
                  rows={2}
                  aria-invalid={Boolean(fieldErrors.popup_description)}
                />
                {fieldErrors.popup_description ? (
                  <p className="text-xs text-destructive">
                    {fieldErrors.popup_description}
                  </p>
                ) : null}
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="popup-position"
                    className="text-xs font-medium"
                  >
                    Posisi Popup
                  </Label>
                  <Select
                    value={formValues.popup_position}
                    onValueChange={(value) =>
                      updateField("popup_position", value as PopupPosition)
                    }
                  >
                    <SelectTrigger id="popup-position" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {POPUP_POSITION_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="popup-delay" className="text-xs font-medium">
                    Waktu Tunda
                  </Label>
                  <Select
                    value={String(formValues.popup_delay)}
                    onValueChange={(value) =>
                      updateField(
                        "popup_delay",
                        Number(value) as PopupDelay
                      )
                    }
                  >
                    <SelectTrigger id="popup-delay" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {POPUP_DELAY_OPTIONS.map((option) => (
                        <SelectItem
                          key={option.value}
                          value={String(option.value)}
                        >
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="popup-frequency"
                    className="text-xs font-medium"
                  >
                    Frekuensi Tampilan
                  </Label>
                  <Select
                    value={formValues.popup_frequency}
                    onValueChange={(value) =>
                      updateField("popup_frequency", value as PopupFrequency)
                    }
                  >
                    <SelectTrigger id="popup-frequency" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {POPUP_FREQUENCY_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {formValues.popup_frequency === "once_per_user" ? (
                <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                  <Info className="mt-0.5 size-3.5 shrink-0 text-foreground" />
                  <p className="leading-relaxed">
                    Frekuensi <span className="font-medium text-foreground">Sekali per pengguna</span>{" "}
                    akan memanfaatkan identitas pengguna terverifikasi dari
                    aplikasi sumber, bukan mengandalkan identitas browser semata.
                  </p>
                </div>
              ) : null}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="submit-label" className="text-xs font-medium">
                    Teks Tombol Kirim
                  </Label>
                  <Input
                    id="submit-label"
                    value={formValues.submit_label}
                    onChange={(event) =>
                      updateField("submit_label", event.target.value)
                    }
                    placeholder="Kirim Rating"
                    aria-invalid={Boolean(fieldErrors.submit_label)}
                  />
                  {fieldErrors.submit_label ? (
                    <p className="text-xs text-destructive">
                      {fieldErrors.submit_label}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="success-message"
                    className="text-xs font-medium"
                  >
                    Pesan Setelah Berhasil
                  </Label>
                  <Input
                    id="success-message"
                    value={formValues.success_message}
                    onChange={(event) =>
                      updateField("success_message", event.target.value)
                    }
                    placeholder="Terima kasih! Penilaian Anda berhasil dikirim."
                    aria-invalid={Boolean(fieldErrors.success_message)}
                  />
                  {fieldErrors.success_message ? (
                    <p className="text-xs text-destructive">
                      {fieldErrors.success_message}
                    </p>
                  ) : null}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base font-medium">
                <Palette className="size-4 text-muted-foreground" />
                <span>F. Pengaturan Tampilan Visual</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Sesuaikan tema, warna aksen utama, dan bentuk sudut widget.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="appearance-theme"
                    className="text-xs font-medium"
                  >
                    Tema Widget
                  </Label>
                  <Select
                    value={formValues.appearance.theme}
                    onValueChange={(value) => {
                      setSaveFeedback(null);
                      setFormValues((prev) => ({
                        ...prev,
                        appearance: {
                          ...prev.appearance,
                          theme: value as AppearanceTheme,
                        },
                      }));
                    }}
                  >
                    <SelectTrigger id="appearance-theme" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {APPEARANCE_THEME_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="appearance-radius"
                    className="text-xs font-medium"
                  >
                    Bentuk Sudut Komponen
                  </Label>
                  <Select
                    value={formValues.appearance.borderRadius}
                    onValueChange={(value) => {
                      setSaveFeedback(null);
                      setFormValues((prev) => ({
                        ...prev,
                        appearance: {
                          ...prev.appearance,
                          borderRadius: value as AppearanceRadius,
                        },
                      }));
                    }}
                  >
                    <SelectTrigger id="appearance-radius" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {APPEARANCE_RADIUS_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="accent-color" className="text-xs font-medium">
                  Warna Aksen Utama
                </Label>
                <div className="flex flex-wrap items-center gap-2">
                  {ACCENT_COLOR_PRESETS.map((preset) => {
                    const selected =
                      formValues.appearance.accentColor.toLowerCase() ===
                      preset.value.toLowerCase();

                    return (
                      <button
                        key={preset.value}
                        type="button"
                        onClick={() => {
                          setSaveFeedback(null);
                          setFieldErrors((prev) => ({
                            ...prev,
                            "appearance.accentColor": undefined,
                          }));
                          setFormValues((prev) => ({
                            ...prev,
                            appearance: {
                              ...prev.appearance,
                              accentColor: preset.value,
                            },
                          }));
                        }}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-colors",
                          selected
                            ? "border-foreground bg-muted/60 font-medium text-foreground"
                            : "border-border text-muted-foreground hover:text-foreground"
                        )}
                      >
                        <span
                          className="size-3 rounded-full border border-black/10"
                          style={{ backgroundColor: preset.value }}
                        />
                        <span>{preset.label}</span>
                      </button>
                    );
                  })}

                  <div className="flex items-center gap-2">
                    <span
                      className="size-6 shrink-0 rounded-md border border-border"
                      style={{
                        backgroundColor: /^#[0-9a-fA-F]{6}$/.test(
                          formValues.appearance.accentColor
                        )
                          ? formValues.appearance.accentColor
                          : "#2563eb",
                      }}
                    />
                    <Input
                      id="accent-color"
                      value={formValues.appearance.accentColor}
                      onChange={(event) => {
                        setSaveFeedback(null);
                        setFieldErrors((prev) => ({
                          ...prev,
                          "appearance.accentColor": undefined,
                        }));
                        setFormValues((prev) => ({
                          ...prev,
                          appearance: {
                            ...prev.appearance,
                            accentColor: event.target.value,
                          },
                        }));
                      }}
                      placeholder="#2563eb"
                      aria-invalid={Boolean(
                        fieldErrors["appearance.accentColor"]
                      )}
                      className="w-28 font-mono text-xs"
                    />
                  </div>
                </div>
                {fieldErrors["appearance.accentColor"] ? (
                  <p className="text-xs text-destructive">
                    {fieldErrors["appearance.accentColor"]}
                  </p>
                ) : null}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="xl:col-span-5">
          <div className="xl:sticky xl:top-20">
            <ConfigLivePreview values={formValues} />
          </div>
        </div>
      </div>
    </div>
  );
}
