"use client";

import { useTransition } from "react";
import { Loader2, LogOut } from "lucide-react";
import { logoutAdmin } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";

interface LogoutButtonProps {
  onBeforeLogout?: () => void;
}

export function LogoutButton({ onBeforeLogout }: LogoutButtonProps) {
  const [isPending, startTransition] = useTransition();

  function handleLogout() {
    onBeforeLogout?.();
    startTransition(async () => {
      await logoutAdmin();
    });
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={handleLogout}
      disabled={isPending}
      className="w-full justify-start gap-2.5 px-2.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
    >
      {isPending ? (
        <>
          <Loader2 className="size-4 shrink-0 animate-spin" />
          <span>Keluar...</span>
        </>
      ) : (
        <>
          <LogOut className="size-4 shrink-0" />
          <span>Logout</span>
        </>
      )}
    </Button>
  );
}
