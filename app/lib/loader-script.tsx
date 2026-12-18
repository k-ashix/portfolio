const IS_DEV = process.env.NODE_ENV === "development";

/**
 * Synchronously marks `document.documentElement.dataset.loader = "preview"`
 * before first paint when running in development or with `?loader`. Production
 * default visits keep the Hero immediately paint-visible without an opaque curtain.
 */
export function LoaderScript() {
  const code = IS_DEV
    ? 'document.documentElement.dataset.loader="preview";'
    : 'try{if(new URLSearchParams(location.search).has("loader"))document.documentElement.dataset.loader="preview";}catch(e){}';

  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}
