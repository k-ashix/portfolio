const IS_DEV = process.env.NODE_ENV === "development";

/**
 * Synchronously marks `document.documentElement.dataset.loader` before first paint:
 * - `"preview"` in development or with `?loader` (paced preview duration).
 * - `"loading"` in production so the curtain shows while real resources
 *   (window load, fonts, and hero portrait) load, then splits open.
 */
export function LoaderScript() {
  const code = IS_DEV
    ? 'document.documentElement.dataset.loader="preview";'
    : 'try{document.documentElement.dataset.loader=new URLSearchParams(location.search).has("loader")?"preview":"loading";}catch(e){document.documentElement.dataset.loader="loading";}';

  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}
