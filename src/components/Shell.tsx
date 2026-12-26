import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

export function Shell({
  title,
  subtitle,
  back,
  children,
}: {
  title?: string;
  subtitle?: string;
  back?: string;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col px-5 pb-10 pt-6 screen-in">
      {(title || back) && (
        <header className="mb-5 flex items-center gap-3">
          {back && (
            <Link
              to={back}
              aria-label="Voltar"
              className="btn-pop btn-ghost flex h-11 w-11 shrink-0 items-center justify-center text-lg"
            >
              ←
            </Link>
          )}
          <div>
            {title && <h1 className="text-2xl font-bold">{title}</h1>}
            {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
          </div>
        </header>
      )}
      {children}
    </main>
  );
}
