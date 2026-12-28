import React from 'react';
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, within, cleanup } from '@testing-library/react';
import { AboutSubpage } from './SectionPages';

const profile = {
  partnershipPriorities: ['AR priority 1', 'AR priority 2'],
  partnershipPrioritiesEn: ['EN priority 1', 'EN priority 2'],
  strategicObjectives: ['AR objective 1', 'AR objective 2'],
  strategicObjectivesEn: ['EN objective 1', 'EN objective 2'],
  institutionalManualAreas: ['AR manual 1', 'AR manual 2'],
  institutionalManualAreasEn: ['EN manual 1', 'EN manual 2'],
};

const renderAbout = (language) => render(<AboutSubpage data={{ profile }} language={language} />);

const sectionFor = (headingName) => screen.getByRole('heading', { name: headingName }).closest('section');

describe('AboutSubpage localized arrays', () => {
  afterEach(() => cleanup());

  it('renders English arrays when language="en"', () => {
    renderAbout('en');

    const objectives = sectionFor('Strategic Objectives');
    expect(within(objectives).getAllByRole('listitem')).toHaveLength(2);
    expect(within(objectives).getByText('EN objective 1')).toBeInTheDocument();
    expect(within(objectives).queryByText('AR objective 1')).not.toBeInTheDocument();

    const manuals = sectionFor('Institutional Manuals and Policies (14)');
    expect(within(manuals).getAllByRole('listitem')).toHaveLength(2);
    expect(within(manuals).getByText('EN manual 1')).toBeInTheDocument();
    expect(within(manuals).queryByText('AR manual 1')).not.toBeInTheDocument();

    const priorities = sectionFor('Partnership Priority Areas');
    expect(within(priorities).getAllByRole('listitem')).toHaveLength(2);
    expect(within(priorities).getByText('EN priority 1')).toBeInTheDocument();
    expect(within(priorities).queryByText('AR priority 1')).not.toBeInTheDocument();
  });

  it('renders Arabic arrays when language="ar"', () => {
    renderAbout('ar');

    const objectives = sectionFor('الأهداف الاستراتيجية');
    expect(within(objectives).getAllByRole('listitem')).toHaveLength(2);
    expect(within(objectives).getByText('AR objective 1')).toBeInTheDocument();
    expect(within(objectives).queryByText('EN objective 1')).not.toBeInTheDocument();

    const manuals = sectionFor('الكتيبات والسياسات المؤسسية (14)');
    expect(within(manuals).getAllByRole('listitem')).toHaveLength(2);
    expect(within(manuals).getByText('AR manual 1')).toBeInTheDocument();
    expect(within(manuals).queryByText('EN manual 1')).not.toBeInTheDocument();

    const priorities = sectionFor('أولويات الشراكة والتعاون');
    expect(within(priorities).getAllByRole('listitem')).toHaveLength(2);
    expect(within(priorities).getByText('AR priority 1')).toBeInTheDocument();
    expect(within(priorities).queryByText('EN priority 1')).not.toBeInTheDocument();
  });

  it('does not render an empty section', () => {
    render(
      <AboutSubpage
        data={{
          profile: { strategicObjectives: [], strategicObjectivesEn: [] },
        }}
        language="en"
      />,
    );

    expect(screen.queryByRole('heading', { name: 'Strategic Objectives' })).not.toBeInTheDocument();
  });
});