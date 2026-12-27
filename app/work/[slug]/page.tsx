import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import {
  ENGINEERING_PROJECTS,
  WORK_QUERY_PARAM,
} from "@/app/components/Engineering";

// Resolve canonical hyphenated IDs (e.g. `edu-babu`) and shorthand aliases
// (e.g. `edubabu`, `blendx`) against `ENGINEERING_PROJECTS`.
function resolveProjectId(rawSlug: string): string | null {
  const normalized = rawSlug.trim().toLowerCase();
  if (!normalized) return null;

  const exact = ENGINEERING_PROJECTS.find(
    (project) => project.id.toLowerCase() === normalized
  );
  if (exact) return exact.id;

  const compact = normalized.replaceAll("-", "");
  const alias = ENGINEERING_PROJECTS.find(
    (project) => project.id.toLowerCase().replaceAll("-", "") === compact
  );
  return alias ? alias.id : null;
}

export function generateStaticParams() {
  const slugs = new Set<string>();
  for (const project of ENGINEERING_PROJECTS) {
    slugs.add(project.id);
    slugs.add(project.id.replaceAll("-", ""));
  }
  return Array.from(slugs, (slug) => ({ slug }));
}

async function WorkProjectRedirect({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<never> {
  const { slug } = await params;
  const projectId = resolveProjectId(slug);

  if (!projectId) {
    notFound();
  }

  // TODO: Render the dedicated full-README case-study page here when built
  // (optionally paired with an intercepting `@modal/(.)work/[slug]` route).
  redirect(`/?${WORK_QUERY_PARAM}=${projectId}`);
}

export default function WorkProjectRedirectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <WorkProjectRedirect params={params} />
    </Suspense>
  );
}
