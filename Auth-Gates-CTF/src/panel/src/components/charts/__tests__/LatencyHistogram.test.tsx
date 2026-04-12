import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import LatencyHistogram from '../LatencyHistogram';
import React from 'react';

// Mock Recharts since it doesn't play well with JSDOM / Vitest
vi.mock('recharts', () => ({
    BarChart: ({ children }: { children: React.ReactNode }) => <div data-testid="bar-chart">{children}</div>,
    Bar: () => <div data-testid="bar" />,
    XAxis: () => <div data-testid="x-axis" />,
    YAxis: () => <div data-testid="y-axis" />,
    Tooltip: () => <div data-testid="tooltip" />,
    ResponsiveContainer: ({ children }: { children: React.ReactNode }) => <div data-testid="responsive-container">{children}</div>,
    ReferenceLine: () => <div data-testid="reference-line" />,
    Cell: () => <div data-testid="cell" />,
}));

describe('LatencyHistogram', () => {
    it('renders empty state correctly', () => {
        render(<LatencyHistogram samples={[]} />);
        expect(screen.getByText(/Latency Distribution/i)).toBeInTheDocument();
        expect(screen.getByTestId('responsive-container')).toBeInTheDocument();
    });

    it('processes sample data correctly', () => {
        const samples = [100, 200, 300, 400, 500, 1000, 2000, 5000];
        render(<LatencyHistogram samples={samples} />);
        
        // Check for percentile indicators
        expect(screen.getByText(/p50/i)).toBeInTheDocument();
        expect(screen.getByText(/p95/i)).toBeInTheDocument();
        expect(screen.getByText(/p99/i)).toBeInTheDocument();
    });
});
