"use client";

/** Applies a saved theme before the first paint, so dark mode never flashes white. */
export function ThemeScript() {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{
        __html: `try{if(localStorage.getItem("sp_theme")==="dark")document.documentElement.dataset.theme="dark"}catch{}`,
      }}
    />
  );
}
