/**
 * Testimonials. Empty on purpose: the section stays hidden until real quotes are added.
 *
 * Only add a quote the person has agreed to have published, in their own words.
 * Use a role and company type rather than a client name if the client must stay anonymous,
 * e.g. { quote: '…', name: 'Jane Doe', role: 'Engineering Manager, retail SaaS' }.
 */
export interface Testimonial {
  quote: string;
  name: string;
  role: string;
}

export const TESTIMONIALS: Testimonial[] = [];
