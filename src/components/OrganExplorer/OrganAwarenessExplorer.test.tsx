import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { OrganAwarenessExplorer } from './OrganAwarenessExplorer';
import { FALLBACK_ORGAN_PROFILES, FALLBACK_ORGAN_VIDEOS } from './organTypes';

describe('OrganAwarenessExplorer', () => {
  it('renders interactive human body and displays 4 organ facts and video mode on selection', () => {
    const onPledgeClick = vi.fn();

    render(
      <OrganAwarenessExplorer
        organs={FALLBACK_ORGAN_PROFILES}
        videos={FALLBACK_ORGAN_VIDEOS}
        onPledgeClick={onPledgeClick}
      />
    );

    expect(
      screen.getByRole('img', {
        name: /Interactive human body diagram for organ donation awareness/i,
      })
    ).toBeInTheDocument();

    // Click Kidneys via SVG hotspot
    const kidneyButton = screen.getByRole('button', { name: /Kidneys:/i });
    fireEvent.click(kidneyButton);

    // Verify all 4 required facts are visible
    expect(screen.getByText(/What This Organ Does/i)).toBeInTheDocument();
    expect(screen.getByText(/People Waiting/i)).toBeInTheDocument();
    expect(screen.getByText(/70,000\+/i)).toBeInTheDocument();
    expect(screen.getByText(/When It Can Be Donated/i)).toBeInTheDocument();
    expect(screen.getByText(/Dying \/ Year \(Unavailable\)/i)).toBeInTheDocument();
    expect(screen.getByText(/150,000\+/i)).toBeInTheDocument();

    // Switch to Watch Video tab
    fireEvent.click(screen.getByRole('tab', { name: /Watch Video/i }));
    expect(screen.getByText(/Living & Deceased Kidney Donation Explained/i)).toBeInTheDocument();
  });
});
