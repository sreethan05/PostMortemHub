import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { IncidentModal } from '../src/components/IncidentModals.jsx';

const jsonResponse = (payload) => ({
  ok: true,
  json: async () => payload,
});

describe('incident report dialog', () => {
  it('shows verified history matches before submitting and keeps lookup read-only', async () => {
    const user = userEvent.setup();
    const onCreated = vi.fn();
    const matchingIncident = {
      incident: {
        _id: 'resolved-checkout-incident',
        title: 'Checkout database connections timed out',
        service: 'Checkout API',
        rootCause: 'The connection pool was exhausted.',
        fix: 'Raised the pool limit and added saturation alerts.',
      },
      score: 0.72,
      reasons: ['Same service: Checkout API', 'Shared symptoms: checkout, timeout'],
    };
    const fetchMock = vi.fn(async () => jsonResponse({ suggestions: [matchingIncident] }));
    vi.stubGlobal('fetch', fetchMock);

    render(
      <IncidentModal
        token="test-session-token"
        services={['Checkout API']}
        onClose={vi.fn()}
        onCreated={onCreated}
      />,
    );

    await user.type(
      screen.getByLabelText('Incident title'),
      'Checkout API connection timeout under traffic',
    );
    await user.type(
      screen.getByLabelText('Description'),
      'Checkout requests time out when database connections saturate.',
    );

    expect(
      await screen.findByText('Raised the pool limit and added saturation alerts.'),
    ).toBeTruthy();
    expect(screen.getByText('The connection pool was exhausted.')).toBeTruthy();
    expect(screen.getByText('Shared symptoms: checkout, timeout')).toBeTruthy();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe('/api/incidents/similar');
    expect(fetchMock.mock.calls[0][1].method).toBe('POST');
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      title: 'Checkout API connection timeout under traffic',
      description: 'Checkout requests time out when database connections saturate.',
      service: 'Checkout API',
    });
    expect(onCreated).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /Create incident/ })).toBeTruthy();
  });

  it('keeps the report form usable when history lookup fails', async () => {
    const user = userEvent.setup();
    const onCreated = vi.fn();
    const fetchMock = vi.fn(async () => ({
      ok: false,
      json: async () => ({ error: 'History service unavailable.' }),
    }));
    vi.stubGlobal('fetch', fetchMock);

    render(
      <IncidentModal
        token="test-session-token"
        services={['Checkout API']}
        onClose={vi.fn()}
        onCreated={onCreated}
      />,
    );

    await user.type(screen.getByLabelText('Incident title'), 'Checkout API timeout after deploy');
    await user.type(
      screen.getByLabelText('Description'),
      'Checkout requests time out when database connections saturate.',
    );
    expect(
      await screen.findByText(
        'Incident history could not be checked. You can still submit the report.',
      ),
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: /Create incident/ })).toBeTruthy();
    expect(onCreated).not.toHaveBeenCalled();
  });
});
