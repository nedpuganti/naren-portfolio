/** The fields needed to spot a project in a chat answer. */
export interface MentionableProject {
  id: string;
  title: string;
  client: string;
}

/**
 * Projects named in an AI answer, in the order they first appear (at most `limit`).
 * Skips very short titles and titles that are just the client's name (e.g. "Aboveo"),
 * which show up in most answers without meaning that one project.
 */
export function projectsMentioned<T extends MentionableProject>(text: string, projects: readonly T[], limit = 3): T[] {
  const haystack = text.toLowerCase();

  return projects
    .filter((project) => project.title.length >= 5 && project.title.toLowerCase() !== project.client.toLowerCase())
    .map((project) => ({ project, at: haystack.indexOf(project.title.toLowerCase()) }))
    .filter((match) => match.at >= 0)
    .sort((a, b) => a.at - b.at)
    .slice(0, limit)
    .map((match) => match.project);
}
