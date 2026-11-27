import React from 'react';
import Marquee from './Marquee';
import { PROJECTS } from '../constants';
import { hexToTriple } from '../lib/color';

const TAGS = Array.from(new Set(PROJECTS.flatMap((p) => p.tags)));

/** The Y of the logo, used as the divider between names. */
const Glyph: React.FC = () => (
  <svg viewBox="-1 -1 42 44" className="tape-glyph" fill="none" aria-hidden="true">
    <path d="M20 36.667V20M20 20L5 5M20 20L35 5" stroke="currentColor" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Two counter-running strips between the hero and the projects: every project name, then every tag. */
const ProjectsMarquee: React.FC = () => {
  return (
    <section className="tape" aria-label="项目一览">
      <Marquee speed={1.3} className="tape-names">
        {PROJECTS.map((project) => (
          <React.Fragment key={project.id}>
            <a
              href={project.website || project.link}
              target="_blank"
              rel="noreferrer"
              className="tape-name tinted"
              style={{ '--accent': hexToTriple(project.theme.accent) } as React.CSSProperties}
            >
              {project.name}
            </a>
            <Glyph />
          </React.Fragment>
        ))}
      </Marquee>

      <Marquee speed={0.7} reverse className="tape-tags">
        {TAGS.map((tag) => (
          <React.Fragment key={tag}>
            <span className="tape-tag">{tag}</span>
            <span className="tape-rule" aria-hidden="true" />
          </React.Fragment>
        ))}
      </Marquee>
    </section>
  );
};

export default ProjectsMarquee;
