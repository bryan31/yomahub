import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Project } from '../types';
import { hexToTriple } from '../lib/color';
import Scramble from './Scramble';

interface ProjectCardProps {
  project: Project;
  active: boolean;
  /** Hands the panel element to the stream, which drives its --d / --ad properties. */
  panelRef: (el: HTMLElement | null) => void;
}

const ProjectCard: React.FC<ProjectCardProps> = ({ project, active, panelRef }) => {
  const Icon = project.icon;
  // The repository button names where the code lives.
  const repoHost = project.link.includes('github.com') ? 'GitHub' : 'Gitee';
  const rootRef = useRef<HTMLElement | null>(null);
  const plateRef = useRef<HTMLDivElement>(null);
  const [plays, setPlays] = useState(0);

  // Decode the stat each time the panel comes properly into view.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setPlays((n) => n + 1);
      },
      { threshold: 0.6 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // The plate tilts toward the pointer and a light follows it.
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = plateRef.current;
    if (!el || e.pointerType === 'touch') return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
    el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
    el.style.setProperty('--ry', `${((px - 0.5) * 7).toFixed(2)}deg`);
    el.style.setProperty('--rx', `${((0.5 - py) * 6).toFixed(2)}deg`);
    el.style.setProperty('--spot', '1');
  };
  const onLeave = () => {
    const el = plateRef.current;
    if (!el) return;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
    el.style.setProperty('--spot', '0');
  };

  return (
    <article
      ref={(el) => {
        rootRef.current = el;
        panelRef(el);
      }}
      id={`project-${project.id}`}
      className={`panel tinted ${active ? 'is-active' : ''}`}
      style={{ '--accent': hexToTriple(project.theme.accent) } as React.CSSProperties}
      aria-labelledby={`project-${project.id}-name`}
    >
      <h3 id={`project-${project.id}-name`} className="panel-name font-display">
        {project.name}
      </h3>

      <div className="panel-stage">
        <div ref={plateRef} className="panel-plate" onPointerMove={onMove} onPointerLeave={onLeave}>
          <div className="panel-body">
            <p className="panel-desc">{project.description}</p>
            <p className="panel-long">{project.longDescription}</p>
            <ul className="panel-tags">
              {project.tags.map((tag) => (
                <li key={tag}>{tag}</li>
              ))}
            </ul>
            <div className="panel-actions">
              {project.website && (
                <a href={project.website} target="_blank" rel="noreferrer" className="btn btn-solid">
                  访问官网
                  <ArrowUpRight size={17} strokeWidth={2.4} aria-hidden="true" />
                </a>
              )}
              <a
                href={project.link}
                target="_blank"
                rel="noreferrer"
                className={`btn ${project.website ? 'btn-ghost' : 'btn-solid'}`}
              >
                {repoHost} 仓库
                <ArrowUpRight size={17} strokeWidth={2.4} aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="panel-side">
            <div className="orb" aria-hidden="true">
              <span className="orb-ring" />
              <span className="orb-core">
                {project.logo ? <img src={project.logo} alt="" /> : Icon && <Icon strokeWidth={1.8} />}
              </span>
            </div>
            {project.stats && (
              <p className="panel-stat">
                <Scramble className="panel-stat-value" text={project.stats.value} play={plays > 0} playKey={plays} stagger={60} />
                <span className="panel-stat-label">{project.stats.label}</span>
              </p>
            )}
          </div>
        </div>
      </div>
    </article>
  );
};

export default ProjectCard;
