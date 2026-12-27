import { redirect } from "next/navigation";

// Redirect `/showcase` straight to the SphereShowcase section on `/`.
// TODO: Replace with a dedicated `/showcase` route if Showcase moves off `/`.
export default function ShowcaseRedirectPage() {
  redirect("/#showcase");
}
