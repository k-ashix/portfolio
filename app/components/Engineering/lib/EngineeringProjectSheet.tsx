import { MediaFrame } from "@/app/components/MediaFrame";
import { EngineeringReadMore } from "./EngineeringReadMore";
import {
  ENGINEERING_SPLIT_GRID_CLASS,
  EngineeringSheetFrame,
} from "./EngineeringSheetFrame";
import type { EngineeringProject } from "./projects";

export interface EngineeringProjectSheetProps {
  project: EngineeringProject;
}

export function EngineeringProjectSheet({
  project,
}: EngineeringProjectSheetProps) {
  const isMediaFirst = project.align === "right";

  const copyBlock = (
    <div
      data-engineering-project-copy=""
      className={`flex flex-col gap-6 sm:gap-8 ${isMediaFirst ? "lg:order-2" : "lg:order-1"}`}
    >
      <div className="flex flex-col gap-2">
        {project.eyebrow && (
          <p className="engineering-project-eyebrow m-0">{project.eyebrow}</p>
        )}
        <h3
          data-engineering-project-reveal="chars"
          data-headline-ink="fg"
          className="engineering-project-title m-0"
        >
          {project.title}
        </h3>
      </div>

      <div className="flex flex-col gap-1.5">
        <p
          data-engineering-project-reveal="words"
          data-headline-ink="muted"
          className="engineering-project-subtitle m-0"
        >
          {project.subtitle}
        </p>
        <p
          data-engineering-project-reveal="words"
          data-headline-ink="fg"
          className="engineering-project-tagline m-0"
        >
          {project.tagline}
        </p>
      </div>

      {project.highlights.length > 0 && (
        <ul className="engineering-project-list m-0 flex list-none flex-col gap-2 p-0">
          {project.highlights.map((item) => (
            <li key={item} className="engineering-project-item">
              <span aria-hidden="true" className="engineering-project-bullet">
                -
              </span>{" "}
              {item}
            </li>
          ))}
        </ul>
      )}

      <EngineeringReadMore
        workId={project.id}
        storyId={project.storyId}
        workTitle={project.title}
        label={project.cta?.label ?? "Read More"}
        href={project.cta?.href}
        direction={isMediaFirst ? "from-left" : "from-right"}
      />
    </div>
  );

  const mediaBlock = (
    <div className={isMediaFirst ? "lg:order-1" : "lg:order-2"}>
      <MediaFrame
        src={project.media?.src}
        alt={project.media?.alt}
        sizes="(min-width: 1024px) 44vw, 90vw"
        seam
      />
    </div>
  );

  return (
    <EngineeringSheetFrame as="article">
      <div className={ENGINEERING_SPLIT_GRID_CLASS}>
        {copyBlock}
        {mediaBlock}
      </div>
    </EngineeringSheetFrame>
  );
}
