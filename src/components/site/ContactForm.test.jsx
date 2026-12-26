import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ContactForm from './ContactForm';

const invokeMock = vi.fn();

vi.mock('../../lib/supabase/browser-client', () => ({
  getSupabaseBrowserClient: () => ({
    functions: { invoke: invokeMock },
  }),
}));

describe('ContactForm integration', () => {
  beforeEach(() => {
    invokeMock.mockReset();
  });

  it('submits successfully and shows success message', async () => {
    invokeMock.mockResolvedValue({ error: null });
    render(<ContactForm language="en" />);
    fireEvent.change(screen.getByPlaceholderText('Full name'), { target: { value: 'Test User' } });
    fireEvent.change(screen.getByPlaceholderText('name@example.com'), { target: { value: 'test@example.com' } });
    fireEvent.change(screen.getByPlaceholderText('Write your message here…'), { target: { value: 'Hello' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(screen.getByText('Your message was received. Thank you for contacting us.')).toBeInTheDocument());
    expect(invokeMock).toHaveBeenCalledWith('send-contact', expect.objectContaining({
      body: expect.objectContaining({ name: 'Test User', email: 'test@example.com', message: 'Hello' }),
    }));
  });

  it('shows error when submission fails', async () => {
    invokeMock.mockResolvedValue({ error: new Error('fail') });
    render(<ContactForm language="en" />);
    fireEvent.change(screen.getByPlaceholderText('Full name'), { target: { value: 'Test User' } });
    fireEvent.change(screen.getByPlaceholderText('name@example.com'), { target: { value: 'test@example.com' } });
    fireEvent.change(screen.getByPlaceholderText('Write your message here…'), { target: { value: 'Hello' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(screen.getByText('We could not send your message. Please try again shortly.')).toBeInTheDocument());
  });
});
