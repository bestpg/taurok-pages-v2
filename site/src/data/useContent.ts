import { useMemo } from 'react';
import { useI18n } from '../i18n';
import {
  DISCIPLINES,
  STUDIO_METRICS,
  getProjects,
  type ProjectTome,
} from './projects';

export interface Content {
  projects: ProjectTome[];
  metrics: Array<{ value: string; label: string }>;
  disciplines: Array<{
    index: string;
    title: string;
    description: string;
    tools: string[];
  }>;
}

/**
 * Resolve all bilingual content for the active language. Components that render
 * project text should read from here so a language switch re-renders with the
 * right strings.
 */
export function useContent(): Content {
  const { lang } = useI18n();

  return useMemo<Content>(
    () => ({
      projects: getProjects(lang),
      metrics: STUDIO_METRICS.map((m) => ({ value: m.value, label: m.label[lang] })),
      disciplines: DISCIPLINES.map((d) => ({
        index: d.index,
        title: d.title[lang],
        description: d.description[lang],
        tools: d.tools,
      })),
    }),
    [lang],
  );
}