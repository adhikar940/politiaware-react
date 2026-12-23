import React from 'react';
import { render, screen } from '@testing-library/react';
import App from './App';

test('renders without crashing and displays Home route content', async () => {
  const { baseElement } = render(<App />);
  expect(baseElement).toBeDefined();
  expect(await screen.findByText(/Info & Analytics/i)).toBeInTheDocument();
});
