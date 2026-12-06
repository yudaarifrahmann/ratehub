"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { Monitor, Moon, Sun } from "lucide-react";
import { cn } from "cn";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const THEME_MODES = [
  {
    id: "light",
    label: "Terang",
    description: "Latar cerah dengan kontras teks bersih",
    icon: Sun,
  },
  {
    id: "dark",
    label: "Gelap",
    description: "Nyaman di pencahayaan minim",
    icon: Moon,
  },
  {
    id: "system",
    label: "Ikuti Sistem",
    description: "Menyesuaikan tema perangkat",
    icon: Monitor,
  },
] as const;

const emptySubscribe = () => () => {};

export function ThemeSettingsCard() {
  const { theme, setTheme } = useTheme();
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-medium">
          Tampilan Antarmuka
        </CardTitle>
        <CardDescription className="text-xs">
          Pilih mode tampilan light atau dark untuk dashboard admin RateHub.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-3 sm:grid-cols-3">
          {THEME_MODES.map((mode) => {
            const Icon = mode.icon;
            const active = isClient && theme === mode.id;

            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => setTheme(mode.id)}
                className={cn(
                  "flex flex-col items-start gap-2 rounded-lg border p-3.5 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "border-foreground bg-muted/60"
                    : "border-border bg-background hover:bg-muted/40"
                )}
              >
                <div className="flex w-full items-center justify-between">
                  <Icon className="size-4 text-foreground" />
                  <span
                    className={cn(
                      "size-2 rounded-full",
                      active ? "bg-foreground" : "bg-border"
                    )}
                  />
                </div>
                <div className="space-y-0.5">
                  <p className="text-sm font-medium text-foreground">
                    {mode.label}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {mode.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
