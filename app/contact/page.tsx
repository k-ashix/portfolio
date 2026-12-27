import { redirect } from "next/navigation";

// Redirect `/contact` straight to the Footer contact area on `/`.
// TODO: Replace with a dedicated `/contact` page if a form or scheduler is added.
export default function ContactRedirectPage() {
  redirect("/#contact");
}
