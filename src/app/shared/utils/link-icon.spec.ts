import { linkIcon } from './link-icon';

describe('linkIcon', () => {
  it.each([
    [{ url: 'https://example.com', kind: 'app-store' }, 'appstore'],
    [{ url: 'https://apps.apple.com/app/id1', kind: 'website' }, 'appstore'],
    [{ url: 'https://example.com', kind: 'play-store' }, 'play-store'],
    [{ url: 'https://play.google.com/store/apps/details?id=x', kind: 'website' }, 'play-store'],
    [{ url: 'https://www.npmjs.com/package/x', kind: 'website' }, 'npm'],
    [{ url: 'https://GitHub.com/user/repo', kind: 'website' }, 'GH'],
    [{ url: 'https://example.com', kind: 'website' }, 'external']
  ])('picks the icon for %o', (link, icon) => {
    expect(linkIcon(link as Parameters<typeof linkIcon>[0])).toBe(icon);
  });
});
