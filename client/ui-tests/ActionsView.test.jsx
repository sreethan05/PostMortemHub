import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import ActionsView from '../src/components/ActionsView.jsx';

const jsonResponse = (payload) => ({
  ok: true,
  json: async () => payload,
});

describe('workspace prevention action board', () => {
  it('loads the queue, applies filters on the server, and opens the full incident', async () => {
    const user = userEvent.setup();
    const onSelectIncident = vi.fn();
    const incident = {
      _id: 'incident-checkout-1',
      title: 'Checkout database timeout',
      service: 'Checkout API',
      severity: 'High',
      status: 'Resolved',
      description: 'Checkout calls timed out.',
      rootCause: 'The connection pool was full.',
      fix: 'Expanded the pool.',
      timeline: [],
      correctiveActions: [],
    };
    const action = {
      _id: 'action-checkout-1',
      title: 'Install connection saturation alerts',
      owner: 'Platform Team',
      dueDate: '2099-06-15',
      status: 'Open',
      incident: {
        _id: incident._id,
        title: incident.title,
        service: incident.service,
        severity: incident.severity,
        status: incident.status,
      },
    };
    const fetchMock = vi.fn(async (input) => {
      if (String(input).startsWith('/api/actions?')) {
        return jsonResponse({ items: [action], total: 1, page: 1, pages: 1 });
      }
      if (input === `/api/incidents/${incident._id}`) {
        return jsonResponse({ incident });
      }
      throw new Error(`Unexpected request: ${input}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <ActionsView
        token="test-session-token"
        metrics={{ openActions: 2, overdueActions: 1 }}
        revision={0}
        onSelectIncident={onSelectIncident}
      />,
    );

    expect(await screen.findByText(action.title)).toBeTruthy();
    expect(screen.getByText('Platform Team')).toBeTruthy();
    const summary = within(screen.getByRole('region', { name: 'Action summary' }));
    expect(summary.getByText('2')).toBeTruthy();
    expect(summary.getByText('1')).toBeTruthy();

    await user.type(screen.getByLabelText('Search prevention actions'), 'pool');
    await waitFor(() => {
      expect(
        fetchMock.mock.calls.some(([input]) => {
          const params = new URL(String(input), 'http://localhost').searchParams;
          return params.get('q') === 'pool';
        }),
      ).toBe(true);
    });

    await user.selectOptions(screen.getByLabelText('Filter action status'), 'Open');
    await user.click(screen.getByRole('button', { name: 'Overdue only' }));
    await waitFor(() => {
      expect(
        fetchMock.mock.calls.some(([input]) => {
          const params = new URL(String(input), 'http://localhost').searchParams;
          return params.get('status') === 'Open' && params.get('due') === 'overdue';
        }),
      ).toBe(true);
    });

    await user.click(screen.getByRole('button', { name: `Open incident: ${incident.title}` }));
    await waitFor(() => expect(onSelectIncident).toHaveBeenCalledWith(incident));
  });
});
