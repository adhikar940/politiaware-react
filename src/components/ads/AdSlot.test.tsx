import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { AdSlot } from './AdSlot';

describe('AdSlot', () => {
  test('renders desktop rectangle and leaderboard ad spaces', () => {
    render(
      <div>
        <AdSlot variant="rectangle-300x250" />
        <AdSlot variant="leaderboard-728x90" />
      </div>
    );

    expect(screen.getByText('Google AdSense (300×250 Rectangle)')).toBeDefined();
    expect(screen.getByText('Sponsored • Google AdSense Responsive / 728×90 Banner')).toBeDefined();
  });

  test('renders inline-native and mobile adaptive banner spaces', () => {
    render(
      <div>
        <AdSlot variant="inline-native" />
        <AdSlot variant="mobile-adaptive-320x50" />
      </div>
    );

    expect(screen.getByText(/In-Feed Ad Slot/i)).toBeDefined();
    expect(screen.getByText(/320×50 Mobile Adaptive Ad Slot/i)).toBeDefined();
  });
});
