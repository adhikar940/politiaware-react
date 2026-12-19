import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, test, beforeEach } from 'vitest';
import { AdhikarProvider, useAdhikar } from './AdhikarContext';
import { getDomainGraphQLUrl } from '../config/appConfig';

const TestHarness: React.FC = () => {
  const {
    account,
    activeDomain,
    subscriptions,
    createUnifiedAccount,
    setDomainModule,
    toggleSubscription,
    createTextPost,
    getVisiblePostsForTab,
  } = useAdhikar();

  return (
    <div>
      <span data-testid="handle">{account?.handle || 'none'}</span>
      <span data-testid="active-domain">{activeDomain}</span>
      <span data-testid="modules">{JSON.stringify(account?.modules || {})}</span>
      <span data-testid="mp-sub">
        {String(subscriptions.find((s) => s.role === 'MP')?.subscribed)}
      </span>
      <span data-testid="organ-posts-count">{getVisiblePostsForTab('organ').length}</span>

      <button
        type="button"
        onClick={() =>
          createUnifiedAccount({
            handle: 'anita_civic',
            displayName: 'Anita Devi',
            politiTier: 'adhikar',
          })
        }
      >
        Register
      </button>
      <button type="button" onClick={() => setDomainModule('organ', false)}>
        Disable Organ
      </button>
      <button type="button" onClick={() => setDomainModule('organ', true)}>
        Enable Organ
      </button>
      <button type="button" onClick={() => toggleSubscription('MP')}>
        Toggle MP
      </button>
      <button type="button" onClick={() => createTextPost('organ', 'Organ awareness check')}>
        Post Organ
      </button>
    </div>
  );
};

describe('AdhikarContext & multi-domain endpoints', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test('creating an account automatically activates all 4 domains', () => {
    render(
      <AdhikarProvider>
        <TestHarness />
      </AdhikarProvider>
    );

    fireEvent.click(screen.getByText('Register'));
    expect(screen.getByTestId('handle').textContent).toBe('anita_civic');
    expect(JSON.parse(screen.getByTestId('modules').textContent || '{}')).toEqual({
      politiaware: true,
      organ: true,
      sports: true,
      general: true,
    });
  });

  test('can deactivate and reactivate a specific domain without deleting the account', () => {
    render(
      <AdhikarProvider>
        <TestHarness />
      </AdhikarProvider>
    );

    fireEvent.click(screen.getByText('Register'));
    const initialOrganCount = Number(screen.getByTestId('organ-posts-count').textContent);
    expect(initialOrganCount).toBeGreaterThan(0);

    fireEvent.click(screen.getByText('Disable Organ'));
    expect(JSON.parse(screen.getByTestId('modules').textContent || '{}').organ).toBe(false);
    expect(screen.getByTestId('organ-posts-count').textContent).toBe('0');
    expect(screen.getByTestId('handle').textContent).toBe('anita_civic');

    fireEvent.click(screen.getByText('Enable Organ'));
    expect(JSON.parse(screen.getByTestId('modules').textContent || '{}').organ).toBe(true);
    fireEvent.click(screen.getByText('Post Organ'));
    expect(Number(screen.getByTestId('organ-posts-count').textContent)).toBe(initialOrganCount + 1);
  });

  test('auto-subscribes MP/MLA/Ward Member/Sarpanch and allows toggling anytime', () => {
    render(
      <AdhikarProvider>
        <TestHarness />
      </AdhikarProvider>
    );

    expect(screen.getByTestId('mp-sub').textContent).toBe('true');
    fireEvent.click(screen.getByText('Toggle MP'));
    expect(screen.getByTestId('mp-sub').textContent).toBe('false');
  });

  test('resolves isolated domain GraphQL endpoints while preserving Politiaware default', () => {
    expect(getDomainGraphQLUrl('politi')).toContain('/graphql/async/');
    expect(getDomainGraphQLUrl('organ')).toContain('/graphql/organ/');
    expect(getDomainGraphQLUrl('sports')).toContain('/graphql/sports/');
    expect(getDomainGraphQLUrl('social')).toContain('/graphql/social/');
  });
});
