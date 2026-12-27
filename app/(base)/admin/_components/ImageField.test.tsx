import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import ImageField from './ImageField';

describe('ImageField', () => {
  it('renders preview image for valid value', () => {
    render(<ImageField name="image" fileName="imageFile" label="Logo" value="https://example.com/x.jpg" />);
    expect(screen.getByAltText('معاينة Logo')).toBeInTheDocument();
    expect(screen.getByDisplayValue('https://example.com/x.jpg')).toBeInTheDocument();
  });

  it('updates preview when text input changes', () => {
    render(<ImageField name="image" fileName="imageFile" label="Logo" value="" />);
    const input = screen.getByPlaceholderText('/media/site/... أو https://...');
    fireEvent.change(input, { target: { value: 'https://example.com/new.jpg' } });
    expect(screen.getByAltText('معاينة Logo')).toHaveAttribute('src', 'https://example.com/new.jpg');
  });
});
