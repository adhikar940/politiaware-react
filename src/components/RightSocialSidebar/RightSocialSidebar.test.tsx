import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, test } from 'vitest';
import { AdhikarProvider, useAdhikar } from '../../context/AdhikarContext';
import { RightSocialSidebar } from './RightSocialSidebar';

const ModuleToggleHarness: React.FC = () => {
  const { setDomainModule } = useAdhikar();
  return (
    <div>
      <button type="button" onClick={() => setDomainModule('sports', false)}>
        Deactivate Sports
      </button>
      <button type="button" onClick={() => setDomainModule('organ', false)}>
        Deactivate Organ
      </button>
    </div>
  );
};

const renderSidebar = () =>
  render(
    <MemoryRouter>
      <AdhikarProvider>
        <ModuleToggleHarness />
        <RightSocialSidebar />
      </AdhikarProvider>
    </MemoryRouter>
  );

describe('RightSocialSidebar', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test('renders user active status pill and cycles Active -> Away -> Offline -> Active', () => {
    renderSidebar();
    const pill = screen.getByRole('button', { name: /Change active status/i });
    expect(pill).toHaveTextContent('Active');

    fireEvent.click(pill);
    expect(pill).toHaveTextContent('Away');

    fireEvent.click(pill);
    expect(pill).toHaveTextContent('Offline');

    fireEvent.click(pill);
    expect(pill).toHaveTextContent('Active');
  });

  test('shows total friends and all four domain active counts by default', () => {
    renderSidebar();
    expect(screen.getByTestId('total-friends-count')).toHaveTextContent('3');
    expect(screen.getByTestId('domain-active-count-politiaware')).toHaveTextContent('3 active');
    expect(screen.getByTestId('domain-active-count-organ')).toHaveTextContent('2 active');
    expect(screen.getByTestId('domain-active-count-sports')).toHaveTextContent('3 active');
    expect(screen.getByTestId('domain-active-count-general')).toHaveTextContent('3 active');
    expect(screen.queryByTestId('hidden-modules-bar')).not.toBeInTheDocument();
  });

  test('hides deactivated domain counts until user reactivates them', () => {
    renderSidebar();

    fireEvent.click(screen.getByText('Deactivate Sports'));
    fireEvent.click(screen.getByText('Deactivate Organ'));

    expect(screen.queryByTestId('domain-active-card-sports')).not.toBeInTheDocument();
    expect(screen.queryByTestId('domain-active-card-organ')).not.toBeInTheDocument();
    expect(screen.getByTestId('domain-active-card-politiaware')).toBeInTheDocument();
    expect(screen.getByTestId('domain-active-card-general')).toBeInTheDocument();
    expect(screen.getByTestId('hidden-modules-bar')).toHaveTextContent('Hidden: Organ, Sports');

    // Reactivate via the Activate button
    fireEvent.click(screen.getByRole('button', { name: 'Activate' }));

    expect(screen.getByTestId('domain-active-count-organ')).toHaveTextContent('2 active');
    expect(screen.getByTestId('domain-active-count-sports')).toHaveTextContent('3 active');
    expect(screen.queryByTestId('hidden-modules-bar')).not.toBeInTheDocument();
  });

  test('accepting a friend request increments total friends and updates pending badge', () => {
    renderSidebar();
    expect(screen.getByTestId('total-friends-count')).toHaveTextContent('3');
    expect(screen.getByTestId('friend-requests-badge')).toHaveTextContent('1');

    fireEvent.click(screen.getByRole('button', { name: 'Accept' }));

    expect(screen.getByTestId('total-friends-count')).toHaveTextContent('4');
    expect(screen.queryByTestId('friend-requests-badge')).not.toBeInTheDocument();
    expect(screen.getByText('No pending requests')).toBeInTheDocument();
  });

  test('1-on-1 chat window is minimized by default, expands, sends message, and minimizes', () => {
    renderSidebar();
    const dock = screen.getByTestId('one-on-one-chat-dock');
    expect(dock).toHaveClass('minimized');
    expect(screen.queryByTestId('chat-messages-list')).not.toBeInTheDocument();
    expect(screen.getByTestId('chat-unread-badge')).toHaveTextContent('1');

    // Expand chat
    fireEvent.click(screen.getByRole('button', { name: 'Expand chat' }));
    expect(dock).toHaveClass('expanded');
    expect(screen.getByTestId('chat-messages-list')).toHaveTextContent(
      'Hi! Did you check the Ward 4 update?'
    );
    expect(screen.queryByTestId('chat-unread-badge')).not.toBeInTheDocument();

    // Send reply
    const input = screen.getByPlaceholderText('Type a message...');
    fireEvent.change(input, { target: { value: 'Yes, just reading it now!' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }));
    expect(screen.getByTestId('chat-messages-list')).toHaveTextContent(
      'Yes, just reading it now!'
    );

    // Minimize again
    fireEvent.click(screen.getByRole('button', { name: 'Minimize chat' }));
    expect(dock).toHaveClass('minimized');
    expect(screen.queryByTestId('chat-messages-list')).not.toBeInTheDocument();
  });

  test('renders reusable platform-aware ad space inside the right sidebar', () => {
    renderSidebar();
    expect(screen.getByLabelText('Advertisement')).toBeInTheDocument();
    expect(screen.getByText(/Google AdSense • 300×250/i)).toBeInTheDocument();
  });
});
