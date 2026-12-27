import { redirect } from "next/navigation";

// Redirect `/work` straight to the Engineering section on `/`.
// TODO: Replace with a dedicated `/work` index or add `/work/[slug]` full-README routes when ready.
export default function WorkRedirectPage() {
  redirect("/#engineering");
}
