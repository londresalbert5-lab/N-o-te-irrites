import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

export function Shell({
  title,
  subtitle,
  back,
  fixo,
  children,
}: {
  title?: string;
  subtitle?: string;
  back?: string;
  /** Ecrã de altura fixa, sem rolagem. */
  fixo?: boolean;
  children: ReactNode;
}) {
  return (
    <main
      className={`mx-auto flex w-full max-w-md flex-col px-5 screen-in ${
        fixo ? "h-dvh overflow-hidden pb-3 pt-10" : "min-h-screen pb-10 pt-6"
      }`}
    >
      {(title || back) && (
        <header className={`flex items-center gap-3 ${fixo ? "mb-2" : "mb-5"}`}>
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
