import { TECH_LOGOS, TECH_PATTERNS, techLogoFor } from './tech-logos';

describe('techLogoFor', () => {
  it.each([
    ['Angular 22', 'angular'],
    ['NestJS 11', 'nestjs'],
    ['Node.js', 'nodedotjs'],
    ['TypeScript', 'typescript'],
    ['EKS', 'kubernetes'],
    ['Terragrunt', 'terraform'],
    ['Java 21', 'openjdk'],
    ['DGX Spark', 'nvidia'],
    ['C#', 'dotnet']
  ])('maps %s to %s', (name, key) => {
    expect(techLogoFor(name)).toBe(key);
  });

  it('returns null when no logo matches', () => {
    expect(techLogoFor('Control Tower')).toBeNull();
    expect(techLogoFor('')).toBeNull();
  });

  it('only points at logos that exist', () => {
    for (const [, key] of TECH_PATTERNS) {
      expect(TECH_LOGOS[key]).toBeTruthy();
    }
  });
});
