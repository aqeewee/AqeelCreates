import { ArrowUpRight, Film } from 'lucide-react';
import { useState } from 'react';
import type { ProjectItem } from '../data/portfolio';

interface ProjectCardProps {
  project: ProjectItem;
  compact?: boolean;
  onNavigate: (path: string) => void;
}

export function ProjectPosterArt({ project }: { project: ProjectItem }) {
  return (
    <div
      className={`w-full h-full flex flex-col justify-between p-5 sm:p-6 tone-${project.tone}`}
    >
      <div className="flex items-center justify-between text-[11px] font-bold tracking-[0.14em] uppercase opacity-80 tabular-nums">
        <span>AC / {project.number}</span>
        <Film className="w-4 h-4" aria-hidden="true" />
      </div>

      <div className="font-display font-extrabold tracking-tight leading-[0.94] text-2xl sm:text-3xl">
        {project.format === 'short' ? (
          <>
            SHORT
            <br />
            FORM
          </>
        ) : (
          <>
            A STORY.
            <br />
            A NEW
            <br />
            PERSPECTIVE.
          </>
        )}
        <span className="inline-block ml-2 opacity-80" aria-hidden="true">
          ✳
        </span>
      </div>

      <div className="flex items-center justify-between text-[10px] font-semibold tracking-[0.14em] uppercase opacity-75 tabular-nums">
        <span>{project.format === 'short' ? '9:16' : '16:9'} / Video Editing</span>
        <span>Frame {project.number}</span>
      </div>
    </div>
  );
}

export function ProjectCard({
  project,
  compact = false,
  onNavigate,
}: ProjectCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = Boolean(project.poster && !imgFailed);

  return (
    <a
      href={`/work/${project.slug}`}
      data-edge-shine
      onClick={(e) => {
        e.preventDefault();
        onNavigate(`/work/${project.slug}`);
      }}
      className="group block border border-[var(--border)] bg-[var(--card)] transition-colors overflow-hidden"
    >
      <span className="edge-shine-ring" aria-hidden="true" />
      <div
        className={`relative overflow-hidden ${
          compact ? 'aspect-[4/3]' : 'aspect-[4/5]'
        }`}
      >
        {showImage ? (
          <>
            <img
              src={project.poster}
              alt={`${project.title} — ${project.category}`}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
            <div className="absolute top-4 left-4 right-4 flex items-center justify-between text-[11px] font-bold tracking-[0.12em] uppercase text-white/90 tabular-nums">
              <span>AC / {project.number}</span>
              <span>{project.format === 'short' ? '9:16' : '16:9'}</span>
            </div>
            <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between text-white">
              <span className="font-display font-bold text-lg leading-tight">
                {project.title}
              </span>
              <ArrowUpRight className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </div>
          </>
        ) : (
          <ProjectPosterArt project={project} />
        )}
      </div>

      <div className="p-5 flex flex-col items-center justify-center text-center gap-1.5 border-t border-[var(--border)]">
        <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground tabular-nums">
          <span>{project.category}</span>
          <span aria-hidden="true">·</span>
          <span>{project.format === 'short' ? 'Short-form' : 'Long-form'}</span>
        </div>
        <h3 className="inline-flex items-center justify-center gap-1.5 font-display font-bold text-lg leading-snug text-[var(--foreground)] group-hover:text-primary transition-colors">
          <span>{project.title}</span>
          <ArrowUpRight
            className="w-4 h-4 shrink-0 text-muted-foreground group-hover:text-primary transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            aria-hidden="true"
          />
        </h3>
      </div>
    </a>
  );
}
