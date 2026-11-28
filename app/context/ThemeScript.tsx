export interface ThemeScriptProps {
  defaultTheme?: "dark" | "light";
}

const STORAGE_KEY = "portfolio-theme";

export function ThemeScript({ defaultTheme = "dark" }: ThemeScriptProps) {
  const script = `(function(){try{var s=localStorage.getItem("${STORAGE_KEY}");var t=s==="dark"||s==="light"?s:"${defaultTheme}";document.documentElement.dataset.theme=t;var m=document.querySelector('meta[name="color-scheme"]');if(m)m.setAttribute("content",t);}catch(e){}})();`;

  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
