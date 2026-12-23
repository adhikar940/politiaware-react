import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, test } from 'vitest';
import { AdhikarProvider, DomainKey, useAdhikar } from '../../context/AdhikarContext';
import { DomainInfoNavBar } from './DomainInfoNavBar';

const SubTabHarness: React.FC<{ domain: DomainKey }> = ({ domain }) => {
  const { subTab, setSubTab } = useAdhikar();
  return (
    <div>
      <button type="button" onClick={() => setSubTab('info')}>
        Select Info
      </button>
      <button type="button" onClick={() => setSubTab('social')}>
        Select Social
      </button>
      <span data-testid="current-subtab">{subTab}</span>
      <DomainInfoNavBar domain={domain} />
    </div>
  );
};

const renderNav = (domain: DomainKey, initialPath = '/home') =>
  render(
    <MemoryRouter initialEntries={[initialPath]}>
      <AdhikarProvider>
        <SubTabHarness domain={domain} />
      </AdhikarProvider>
    </MemoryRouter>
  );

describe('DomainInfoNavBar', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test('renders exact Politiaware left-menu items when Info is selected and hides on Social', () => {
    renderNav('politiaware', '/home');

    const nav = screen.getByTestId('domain-info-navbar-politiaware');
    expect(nav).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Home/i })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: /Chief Ministers \(CMs\)/i })).toHaveTextContent('31');
    expect(screen.getByRole('button', { name: /Governors/i })).toHaveTextContent('37');
    expect(screen.getByRole('button', { name: /Lok Sabha/i })).toHaveTextContent('544');
    expect(screen.getByRole('button', { name: /Rajya Sabha/i })).toHaveTextContent('244');
    expect(screen.getByRole('button', { name: /Assembly \(MLAs\)/i })).toHaveTextContent('4,108');
    expect(screen.getByRole('button', { name: /Council \(MLCs\)/i })).toHaveTextContent('408');

    fireEvent.click(screen.getByText('Select Social'));
    expect(screen.queryByTestId('domain-info-navbar-politiaware')).not.toBeInTheDocument();

    fireEvent.click(screen.getByText('Select Info'));
    expect(screen.getByTestId('domain-info-navbar-politiaware')).toBeInTheDocument();
  });

  test('renders Organ left-menu items and switches to social tab when Organ Social Tab is clicked', () => {
    renderNav('organ', '/organ');

    expect(screen.getByTestId('domain-info-navbar-organ')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Organ Body Explorer/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Organ Social Tab/i }));
    expect(screen.getByTestId('current-subtab')).toHaveTextContent('social');
    expect(screen.queryByTestId('domain-info-navbar-organ')).not.toBeInTheDocument();
  });

  test('renders Sports left-menu items on Info', () => {
    renderNav('sports', '/sports');

    expect(screen.getByTestId('domain-info-navbar-sports')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Olympic & Health Awareness/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sports Social Tab/i })).toBeInTheDocument();
  });
});
