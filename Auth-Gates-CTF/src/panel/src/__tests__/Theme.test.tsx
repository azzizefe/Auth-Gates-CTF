import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { ThemeProvider, useTheme } from '../context/ThemeContext';
import React from 'react';

const TestComponent = () => {
  const { theme, toggleTheme } = useTheme();
  return (
    <div>
      <span data-testid="theme-val">{theme}</span>
      <button onClick={toggleTheme} data-testid="toggle-btn">Toggle</button>
    </div>
  );
};

describe('Theme System', () => {
  it('should default to dark mode', () => {
    render(
      <ThemeProvider>
        <TestComponent />
      </ThemeProvider>
    );
    expect(screen.getByTestId('theme-val')).toHaveTextContent('dark');
  });

  it('should toggle theme on button click', () => {
    render(
      <ThemeProvider>
        <TestComponent />
      </ThemeProvider>
    );
    
    const btn = screen.getByTestId('toggle-btn');
    fireEvent.click(btn);
    
    expect(screen.getByTestId('theme-val')).toHaveTextContent('light');
  });
});
