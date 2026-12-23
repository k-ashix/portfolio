import { EngineeringReadMore } from "./EngineeringReadMore";
import type { EngineeringProject } from "./projects";

export interface EngineeringLayoutGridProps {
  projects: readonly EngineeringProject[];
}

/**
 * Edge-to-edge responsive subgrid view for Engineering projects:
 * 1 col mobile (<768px), 2 cols tablet (768px+), 3 cols laptop/14–16" (1024px+),
 * 4 cols large/24"+ (>=1800px), 5 cols (>=2300px), and 6 cols (>=2800px).
 * Each card spans 5 shared subgrid rows (`eyebrow`, `title`, `subtitle + tagline`,
 * `bullets`, `CTA`) so sibling cards align on identical baselines without the
 * right-hand preview frame.
 */
export function EngineeringLayoutGrid({
  projects,
}: EngineeringLayoutGridProps) {
  return (
    <div
      role="region"
      aria-label="Engineering projects"
      className="relative z-10 w-full px-4 pt-4 pb-12 sm:pb-16 lg:px-6 lg:pb-20"
    >
      <div className="grid w-full grid-cols-1 gap-x-4 gap-y-0 md:grid-cols-2 lg:grid-cols-3 lg:gap-x-6 min-[1800px]:grid-cols-4 min-[2300px]:grid-cols-5 min-[2800px]:grid-cols-6">
        {projects.map((project) => (
          <article
            key={project.id}
            id={project.id}
            data-grid-card=""
            data-engineering-project-copy=""
            className="engineering-grid-card row-span-5 mb-4 grid min-w-0 grid-rows-subgrid gap-y-0 p-5 sm:p-6 lg:mb-6"
          >
            <div className="flex min-h-[1.25rem] items-end pb-1.5">
              {project.eyebrow ? (
                <p className="engineering-project-eyebrow m-0">
                  {project.eyebrow}
                </p>
              ) : null}
            </div>

            <div className="min-w-0 pb-3.5">
              <h3
                data-engineering-project-reveal="chars"
                data-headline-ink="fg"
                className="engineering-grid-title m-0"
              >
                {project.title}
              </h3>
            </div>

            <div className="flex min-w-0 flex-col gap-1 pb-4">
              <p
                data-engineering-project-reveal="words"
                data-headline-ink="muted"
                className="engineering-grid-subtitle m-0"
              >
                {project.subtitle}
              </p>
              <p
                data-engineering-project-reveal="words"
                data-headline-ink="fg"
                className="engineering-grid-tagline m-0"
              >
                {project.tagline}
              </p>
            </div>

            <div className="min-w-0 pb-5">
              {project.highlights.length > 0 && (
                <ul className="engineering-project-list m-0 flex list-none flex-col gap-1.5 p-0">
                  {project.highlights.map((item) => (
                    <li key={item} className="engineering-project-item">
                      <span
                        aria-hidden="true"
                        className="engineering-project-bullet"
                      >
                        -
                      </span>{" "}
                      {item}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="mt-auto pt-1">
              <EngineeringReadMore
                workId={project.id}
                storyId={project.storyId}
                workTitle={project.title}
                label={project.cta?.label ?? "Read More"}
                href={project.cta?.href}
                direction="from-right"
              />
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
