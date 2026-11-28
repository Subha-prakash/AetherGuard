import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ErrorBoundary } from '../components/common/ErrorBoundary';

function ThrowingComponent({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) {
    throw new Error('Telemetry render failure');
  }
  return <div data-testid="recovered-view">Recovered</div>;
}

describe('ErrorBoundary', () => {
  it('renders fallback UI on error and recovers when Retry View is clicked', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    let shouldThrow = true;

    const { rerender } = render(
      <ErrorBoundary fallbackTitle="Custom Fallback">
        <ThrowingComponent shouldThrow={shouldThrow} />
      </ErrorBoundary>
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Custom Fallback');
    expect(screen.getByRole('alert')).toHaveTextContent('Telemetry render failure');

    shouldThrow = false;
    rerender(
      <ErrorBoundary fallbackTitle="Custom Fallback">
        <ThrowingComponent shouldThrow={shouldThrow} />
      </ErrorBoundary>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Retry View' }));
    expect(screen.getByTestId('recovered-view')).toBeInTheDocument();

    consoleSpy.mockRestore();
  });
});
