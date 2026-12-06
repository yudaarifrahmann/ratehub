"use client";

import { useState } from "react";
import { CheckCircle2, Eye, RotateCcw, Star } from "lucide-react";
import { cn } from "cn";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  POPUP_FREQUENCY_OPTIONS,
  POPUP_POSITION_OPTIONS,
} from "@/lib/rating-config/schema";
import type { RatingConfigFormValues } from "@/lib/supabase/types";

interface ConfigLivePreviewProps {
  values: RatingConfigFormValues;
}

function getContrastTextColor(hexColor: string): string {
  const clean = hexColor.replace("#", "");
  if (clean.length !== 6) {
    return "#ffffff";
  }

  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

  return luminance > 0.62 ? "#18181b" : "#ffffff";
}

export function ConfigLivePreview({ values }: ConfigLivePreviewProps) {
  const [previewMode, setPreviewMode] = useState<"form" | "success">("form");
  const [selectedValue, setSelectedValue] = useState<number>(
    values.rating_scale
  );

  const activeScale =
    values.rating_type === "stars" ? 5 : values.rating_scale;
  const clampedSelection = Math.min(selectedValue, activeScale);

  const positionLabel =
    POPUP_POSITION_OPTIONS.find((item) => item.value === values.popup_position)
      ?.label ?? values.popup_position;
  const frequencyLabel =
    POPUP_FREQUENCY_OPTIONS.find(
      (item) => item.value === values.popup_frequency
    )?.label ?? values.popup_frequency;

  const isRounded = values.appearance.borderRadius === "rounded";
  const accentColor = /^#[0-9a-fA-F]{6}$/.test(values.appearance.accentColor)
    ? values.appearance.accentColor
    : "#18181b";
  const accentTextColor = getContrastTextColor(accentColor);

  const surfaceThemeClasses =
    values.appearance.theme === "dark"
      ? "border-zinc-800 bg-zinc-950 text-zinc-50"
      : values.appearance.theme === "light"
        ? "border-zinc-200 bg-white text-zinc-950"
        : "border-border bg-card text-card-foreground";

  const mutedTextClasses =
    values.appearance.theme === "dark"
      ? "text-zinc-400"
      : values.appearance.theme === "light"
        ? "text-zinc-500"
        : "text-muted-foreground";

  const subSurfaceClasses =
    values.appearance.theme === "dark"
      ? "border-zinc-800 bg-zinc-900/70"
      : values.appearance.theme === "light"
        ? "border-zinc-200 bg-zinc-50"
        : "border-border bg-muted/40";

  const containerRadiusClass = isRounded ? "rounded-xl" : "rounded-md";
  const controlRadiusClass = isRounded ? "rounded-lg" : "rounded-sm";

  return (
    <Card>
      <CardHeader className="space-y-3 border-b border-border pb-4">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2 text-base font-medium">
              <Eye className="size-4 text-muted-foreground" />
              <span>Preview Konfigurasi</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Simulasi langsung tampilan form &amp; popup tanpa mengirim data ke
              database.
            </CardDescription>
          </div>
          <Badge variant="outline" className="shrink-0 font-normal">
            Live Preview
          </Badge>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant={previewMode === "form" ? "default" : "outline"}
            size="xs"
            onClick={() => setPreviewMode("form")}
          >
            Tampilan Form
          </Button>
          <Button
            type="button"
            variant={previewMode === "success" ? "default" : "outline"}
            size="xs"
            onClick={() => setPreviewMode("success")}
          >
            Pesan Sukses
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-4">
        {!values.is_active || !values.popup_enabled ? (
          <div className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
            {!values.is_active
              ? "Konfigurasi sedang nonaktif. Preview tetap ditampilkan untuk simulasi desain."
              : "Tampilan popup sedang nonaktif. Preview tetap ditampilkan untuk simulasi desain."}
          </div>
        ) : null}

        <div
          className={cn(
            "border p-4 shadow-sm transition-colors",
            surfaceThemeClasses,
            containerRadiusClass
          )}
        >
          {previewMode === "success" ? (
            <div className="flex flex-col items-center justify-center py-6 text-center">
              <div
                className={cn(
                  "flex size-10 items-center justify-center",
                  controlRadiusClass
                )}
                style={{
                  backgroundColor: accentColor,
                  color: accentTextColor,
                }}
              >
                <CheckCircle2 className="size-5" />
              </div>
              <p className="mt-3 text-sm font-medium">
                {values.success_message.trim() ||
                  "Terima kasih atas penilaian Anda."}
              </p>
              <button
                type="button"
                onClick={() => setPreviewMode("form")}
                className={cn(
                  "mt-4 inline-flex items-center gap-1.5 border px-2.5 py-1 text-xs font-medium transition-opacity hover:opacity-80",
                  subSurfaceClasses,
                  controlRadiusClass
                )}
              >
                <RotateCcw className="size-3" />
                <span>Kembali ke Form</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-1 border-b border-current/10 pb-3">
                <p className="text-xs font-medium tracking-wide uppercase opacity-75">
                  {values.popup_title.trim() || "Judul Popup"}
                </p>
                {values.popup_description?.trim() ? (
                  <p className={cn("text-xs leading-relaxed", mutedTextClasses)}>
                    {values.popup_description}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1">
                <p className="text-sm font-medium leading-snug">
                  {values.question_title.trim() || "Judul pertanyaan rating"}
                </p>
                {values.question_description?.trim() ? (
                  <p className={cn("text-xs leading-relaxed", mutedTextClasses)}>
                    {values.question_description}
                  </p>
                ) : null}
              </div>

              {values.collect_name || values.collect_class ? (
                <div
                  className={cn(
                    "space-y-1.5 border p-2.5 text-xs",
                    subSurfaceClasses,
                    controlRadiusClass
                  )}
                >
                  <p className={cn("text-[11px] font-medium", mutedTextClasses)}>
                    Identitas dari aplikasi sumber (otomatis)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {values.collect_name ? (
                      <span
                        className={cn(
                          "border px-2 py-0.5 text-[11px]",
                          subSurfaceClasses,
                          controlRadiusClass
                        )}
                      >
                        Nama: Siswa WebPKL
                      </span>
                    ) : null}
                    {values.collect_class ? (
                      <span
                        className={cn(
                          "border px-2 py-0.5 text-[11px]",
                          subSurfaceClasses,
                          controlRadiusClass
                        )}
                      >
                        Kelas: XII RPL 1
                      </span>
                    ) : null}
                  </div>
                </div>
              ) : null}

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium">
                    Penilaian{" "}
                    <span className={mutedTextClasses}>(Wajib)</span>
                  </span>
                  <span className={cn("tabular-nums", mutedTextClasses)}>
                    {clampedSelection} / {activeScale}
                  </span>
                </div>

                {values.rating_type === "stars" ? (
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((starValue) => {
                      const active = starValue <= clampedSelection;
                      return (
                        <button
                          key={starValue}
                          type="button"
                          onClick={() => setSelectedValue(starValue)}
                          aria-label={`Pilih ${starValue} bintang`}
                          className={cn(
                            "flex size-9 items-center justify-center border transition-colors",
                            controlRadiusClass,
                            active
                              ? "border-transparent"
                              : cn(subSurfaceClasses, mutedTextClasses)
                          )}
                          style={
                            active
                              ? {
                                  backgroundColor: accentColor,
                                  color: accentTextColor,
                                }
                              : undefined
                          }
                        >
                          <Star
                            className={cn(
                              "size-4",
                              active ? "fill-current" : ""
                            )}
                          />
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="grid grid-cols-5 gap-1.5">
                    {Array.from(
                      { length: activeScale },
                      (_, index) => index + 1
                    ).map((numValue) => {
                      const active = numValue === clampedSelection;
                      return (
                        <button
                          key={numValue}
                          type="button"
                          onClick={() => setSelectedValue(numValue)}
                          className={cn(
                            "h-8 border text-xs font-medium tabular-nums transition-colors",
                            controlRadiusClass,
                            active
                              ? "border-transparent"
                              : cn(subSurfaceClasses, "hover:opacity-80")
                          )}
                          style={
                            active
                              ? {
                                  backgroundColor: accentColor,
                                  color: accentTextColor,
                                }
                              : undefined
                          }
                        >
                          {numValue}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {values.enable_comment ? (
                <div className="space-y-1.5">
                  <span className="block text-xs font-medium">
                    Komentar{" "}
                    <span className={mutedTextClasses}>
                      ({values.require_comment ? "Wajib" : "Opsional"})
                    </span>
                  </span>
                  <div
                    className={cn(
                      "min-h-14 border px-2.5 py-2 text-xs",
                      subSurfaceClasses,
                      mutedTextClasses,
                      controlRadiusClass
                    )}
                  >
                    Tulis masukan atau saran Anda...
                  </div>
                </div>
              ) : null}

              <button
                type="button"
                onClick={() => setPreviewMode("success")}
                className={cn(
                  "flex h-9 w-full items-center justify-center px-3 text-xs font-medium transition-opacity hover:opacity-90",
                  controlRadiusClass
                )}
                style={{
                  backgroundColor: accentColor,
                  color: accentTextColor,
                }}
              >
                {values.submit_label.trim() || "Kirim Rating"}
              </button>
            </div>
          )}
        </div>

        <div className="space-y-2 rounded-lg border border-border bg-muted/30 p-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Posisi Popup</span>
            <span className="font-medium text-foreground">{positionLabel}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Waktu Tunda</span>
            <span className="font-medium tabular-nums text-foreground">
              {values.popup_delay} detik
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Frekuensi</span>
            <span className="font-medium text-foreground">
              {frequencyLabel}
            </span>
          </div>

          <div className="pt-1">
            <div className="relative h-14 w-full rounded-md border border-dashed border-border bg-background/80">
              <div
                className={cn(
                  "absolute h-4 w-7 rounded-xs border border-foreground/20",
                  values.popup_position === "center" &&
                    "top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2",
                  values.popup_position === "bottom-right" &&
                    "right-1.5 bottom-1.5",
                  values.popup_position === "bottom-left" &&
                    "bottom-1.5 left-1.5"
                )}
                style={{ backgroundColor: accentColor }}
              />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
