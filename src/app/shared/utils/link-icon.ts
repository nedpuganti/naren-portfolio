import { ProjectLink } from '../../core/models';

/** Icon for a project link, chosen by where it points (store, registry, code host). */
export function linkIcon(link: Pick<ProjectLink, 'url' | 'kind'>): string {
  const url = link.url.toLowerCase();

  if (link.kind === 'app-store' || url.includes('apps.apple.com')) {
    return 'appstore';
  }
  if (link.kind === 'play-store' || url.includes('play.google.com')) {
    return 'play-store';
  }
  if (url.includes('npmjs.com')) {
    return 'npm';
  }
  if (url.includes('github.com')) {
    return 'GH';
  }
  return 'external';
}
