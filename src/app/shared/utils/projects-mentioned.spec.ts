import { projectsMentioned } from './projects-mentioned';

const projects = [
  { id: 'a', title: 'Mercury|One', client: 'Retail' },
  { id: 'b', title: 'Trunow Retailer', client: 'Retail' },
  { id: 'c', title: 'Aboveo', client: 'Aboveo' },
  { id: 'd', title: 'Hub', client: 'Retail' },
  { id: 'e', title: 'Trunow Locations', client: 'Retail' },
  { id: 'f', title: 'Date Picker', client: 'Open source' }
];

describe('projectsMentioned', () => {
  it('returns projects in the order the answer names them', () => {
    const text = 'I built trunow retailer, then Mercury|One.';
    expect(projectsMentioned(text, projects).map((p) => p.id)).toEqual(['b', 'a']);
  });

  it('skips short titles and titles that are just the client name', () => {
    expect(projectsMentioned('At Aboveo I worked on the Hub.', projects)).toEqual([]);
  });

  it('respects the limit', () => {
    const text = 'Mercury|One, Trunow Retailer, Trunow Locations and Date Picker.';
    expect(projectsMentioned(text, projects).map((p) => p.id)).toEqual(['a', 'b', 'e']);
    expect(projectsMentioned(text, projects, 1).map((p) => p.id)).toEqual(['a']);
  });
});
