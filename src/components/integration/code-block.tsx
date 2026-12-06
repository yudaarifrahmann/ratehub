"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";

interface CodeBlockProps {
  title?: string;
  language?: string;
  code: string;
  className?: string;
}

export function CodeBlock({
  title,
  language,
  code,
  className,
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Abaikan jika browser memblokir clipboard API
    }
  }

  return (
    <div
      className={cn(
        "overflow-hidden rounded-lg border border-border bg-muted/30",
        className
      )}
    >
      <div className="flex items-center justify-between gap-2 border-b border-border bg-muted/50 px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          {title ? (
            <span className="truncate text-xs font-medium text-foreground">
              {title}
            </span>
          ) : null}
          {language ? (
            <span className="rounded bg-background px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground ring-1 ring-border">
              {language}
            </span>
          ) : null}
        </div>

        <Button
          type="button"
          variant="ghost"
          size="xs"
          onClick={handleCopy}
          aria-label="Salin kode"
          className="shrink-0 text-muted-foreground hover:text-foreground"
        >
          {copied ? (
            <>
              <Check className="size-3" />
              <span>Disalin</span>
            </>
          ) : (
            <>
              <Copy className="size-3" />
              <span>Salin</span>
            </>
          )}
        </Button>
      </div>

      <pre className="overflow-x-auto p-3.5 font-mono text-xs leading-relaxed text-foreground">
        <code>{code}</code>
      </pre>
    </div>
  );
}
