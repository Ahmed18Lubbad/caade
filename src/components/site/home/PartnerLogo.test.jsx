import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PartnerLogo } from './PartnerLogo';

vi.mock('../site-shared', () => ({
  getText: (_partner, field, language) => `${field}-${language}`,
  responsiveImageProps: () => ({}),
}));

describe('PartnerLogo', () => {
  it('renders an image when logo is valid', () => {
    const partner = { id: 'p1', logo: 'https://example.com/logo.png', name: 'Partner', url: '' };
    render(<PartnerLogo partner={partner} language="en" />);
    expect(screen.getByAltText('name-en')).toBeInTheDocument();
  });

  it('renders a link when url is https', () => {
    const partner = { id: 'p2', logo: '', name: 'Partner', url: 'https://example.com' };
    render(<PartnerLogo partner={partner} language="ar" />);
    expect(screen.getByRole('link')).toHaveAttribute('href', 'https://example.com');
    expect(screen.getByText('name-ar')).toBeInTheDocument();
  });

  it('renders a div when url is not https', () => {
    const partner = { id: 'p3', logo: '', name: 'Partner', url: 'javascript:alert(1)' };
    render(<PartnerLogo partner={partner} language="en" />);
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.getByText('name-en')).toBeInTheDocument();
  });
});
