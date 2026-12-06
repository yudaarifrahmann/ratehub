"use client";

import { useState } from "react";
import { CheckCircle2, Eye, RotateCcw, X } from "lucide-react";
import { cn } from "cn";
import { Star3D } from "@/components/shared/star-3d";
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

  return luminance > 0.65 ? "#18181b" : "#ffffff";
}

function sanitizePreviewAccent(input: string): string {
  if (/^#[0-9a-fA-F]{6}$/.test(input)) {
    const lower = input.toLowerCase();
    if (lower === "#18181b" || lower === "#000000") {
      return "#2563eb";
    }
    return lower;
  }
  return "#2563eb";
}

export function ConfigLivePreview({ values }: ConfigLivePreviewProps) {
  const [previewMode, setPreviewMode] = useState<"form" | "success">("form");
  const [appearanceValue, setAppearanceValue] = useState<number>(5);
  const [appearanceHover, setAppearanceHover] = useState<number>(0);
  const [performanceValue, setPerformanceValue] = useState<number>(4);
  const [performanceHover, setPerformanceHover] = useState<number>(0);

  const positionLabel =
    POPUP_POSITION_OPTIONS.find((item) => item.value === values.popup_position)
      ?.label ?? values.popup_position;
  const frequencyLabel =
    POPUP_FREQUENCY_OPTIONS.find(
      (item) => item.value === values.popup_frequency
    )?.label ?? values.popup_frequency;

  const isRounded = values.appearance.borderRadius === "rounded";
  const accentColor = sanitizePreviewAccent(values.appearance.accentColor);
  const accentTextColor = getContrastTextColor(accentColor);
  const isDarkSurface = values.appearance.theme === "dark";

  const surfaceThemeClasses =
    values.appearance.theme === "dark"
      ? "border-slate-800 bg-slate-900 text-slate-50"
      : values.appearance.theme === "light"
        ? "border-slate-200 bg-white text-slate-900"
        : "border-border bg-card text-card-foreground";

  const mutedTextClasses =
    values.appearance.theme === "dark"
      ? "text-slate-400"
      : values.appearance.theme === "light"
        ? "text-slate-500"
        : "text-muted-foreground";

  const trayClasses =
    values.appearance.theme === "dark"
      ? "border-slate-700 bg-slate-800/80"
      : values.appearance.theme === "light"
        ? "border-slate-200 bg-slate-50"
        : "border-border bg-muted/40";

  const inputSurfaceClasses =
    values.appearance.theme === "dark"
      ? "border-slate-700 bg-slate-950/60"
      : values.appearance.theme === "light"
        ? "border-slate-200 bg-white"
        : "border-border bg-background";

  const containerRadiusClass = isRounded ? "rounded-2xl" : "rounded-lg";
  const controlRadiusClass = isRounded ? "rounded-lg" : "rounded-md";

  const activeAppearance = appearanceHover || appearanceValue;
  const activePerformance = performanceHover || performanceValue;

  return (
    <Card>
      <CardHeader className="space-y-3 border-b border-border pb-4">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2 text-base font-medium">
              <Eye className="size-4 text-muted-foreground" />
              <span>Preview Popup</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Simulasi langsung popup rating compact dengan bintang 3D solid.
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

        <div className="flex justify-center">
          <div
            className={cn(
              "w-full max-w-[348px] overflow-hidden border shadow-md transition-colors",
              surfaceThemeClasses,
              containerRadiusClass
            )}
          >
            <div className="h-1 w-full" style={{ backgroundColor: accentColor }} />

            <div className="p-4">
              {previewMode === "success" ? (
                <div className="flex flex-col items-center justify-center py-4 text-center">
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
                      "Terima kasih! Penilaian kamu berhasil dikirim."}
                  </p>
                  <button
                    type="button"
                    onClick={() => setPreviewMode("form")}
                    className={cn(
                      "mt-3 inline-flex items-center gap-1.5 border px-3 py-1 text-xs font-medium transition-opacity hover:opacity-80",
                      trayClasses,
                      controlRadiusClass
                    )}
                  >
                    <RotateCcw className="size-3" />
                    <span>Kembali</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-[15px] font-bold leading-snug tracking-tight">
                      {values.question_title.trim() ||
                        "Bagaimana pengalaman kamu di Tata Riksa K-One?"}
                    </h3>
                    <span
                      className={cn(
                        "inline-flex size-6 shrink-0 items-center justify-center",
                        mutedTextClasses
                      )}
                      aria-hidden="true"
                    >
                      <X className="size-3.5" />
                    </span>
                  </div>

                  <div className="space-y-1">
                    <p className={cn("text-xs italic font-medium", mutedTextClasses)}>
                      Tampilan Web :
                    </p>
                    <div
                      className={cn(
                        "flex items-center justify-between gap-1 border px-2 py-1.5",
                        trayClasses,
                        controlRadiusClass
                      )}
                    >
                      {[1, 2, 3, 4, 5].map((val) => (
                        <button
                          key={val}
                          type="button"
                          onMouseEnter={() => setAppearanceHover(val)}
                          onMouseLeave={() => setAppearanceHover(0)}
                          onClick={() => setAppearanceValue(val)}
                          aria-label={`Tampilan Web ${val} bintang`}
                          className="flex h-9 flex-1 items-center justify-center rounded-md transition-transform duration-150 hover:-translate-y-0.5 hover:scale-110 active:scale-95"
                        >
                          <Star3D
                            active={val <= activeAppearance}
                            darkSurface={isDarkSurface}
                            size={26}
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <p className={cn("text-xs italic font-medium", mutedTextClasses)}>
                      Performa Web :
                    </p>
                    <div
                      className={cn(
                        "flex items-center justify-between gap-1 border px-2 py-1.5",
                        trayClasses,
                        controlRadiusClass
                      )}
                    >
                      {[1, 2, 3, 4, 5].map((val) => (
                        <button
                          key={val}
                          type="button"
                          onMouseEnter={() => setPerformanceHover(val)}
                          onMouseLeave={() => setPerformanceHover(0)}
                          onClick={() => setPerformanceValue(val)}
                          aria-label={`Performa Web ${val} bintang`}
                          className="flex h-9 flex-1 items-center justify-center rounded-md transition-transform duration-150 hover:-translate-y-0.5 hover:scale-110 active:scale-95"
                        >
                          <Star3D
                            active={val <= activePerformance}
                            darkSurface={isDarkSurface}
                            size={26}
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  {values.enable_comment ? (
                    <div className="space-y-1">
                      <span className="block text-xs font-semibold">
                        Komentar{" "}
                        <span className={cn("font-normal", mutedTextClasses)}>
                          ({values.require_comment ? "wajib" : "opsional"})
                        </span>
                      </span>
                      <div
                        className={cn(
                          "min-h-14 border px-2.5 py-2 text-xs",
                          inputSurfaceClasses,
                          mutedTextClasses,
                          controlRadiusClass
                        )}
                      >
                        Tulis komentar kamu di sini...
                      </div>
                    </div>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => setPreviewMode("success")}
                    className={cn(
                      "flex h-9 w-full items-center justify-center px-3 text-[13px] font-semibold shadow-xs transition-opacity hover:opacity-90",
                      controlRadiusClass
                    )}
                    style={{
                      backgroundColor: accentColor,
                      color: accentTextColor,
                    }}
                  >
                    {values.submit_label.trim() || "Kirim Penilaian"}
                  </button>
                </div>
              )}
            </div>
          </div>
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
