import { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

/**
 * Reusable React ErrorBoundary for catching runtime render errors in lazy-loaded panels.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('AetherGuard ErrorBoundary caught error:', error, info);
  }

  private handleReset = (): void => {
    this.setState({ hasError: false, message: '' });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <section
          role="alert"
          className="bg-error-container text-on-error-container rounded-2xl p-space-lg border border-error/30 flex flex-col gap-3"
        >
          <h2 className="font-display font-bold text-lg">
            {this.props.fallbackTitle ?? 'Something went wrong loading this view'}
          </h2>
          <p className="text-sm">{this.state.message}</p>
          <div>
            <button
              type="button"
              onClick={this.handleReset}
              className="min-h-[44px] px-4 rounded-lg bg-primary text-on-primary text-xs font-bold"
            >
              Retry View
            </button>
          </div>
        </section>
      );
    }

    return this.props.children;
  }
}
