import { Component } from 'react';
import ErrorState from './ErrorState.jsx';

/**
 * Top-level error boundary: catches any render-time crash below it and
 * shows a styled ErrorState instead of a blank white screen. Purely a
 * safety net for the UI - it doesn't change any app behavior when
 * nothing has crashed.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    // eslint-disable-next-line no-console
    console.error('[ErrorBoundary]', error, info);
  }

  handleRetry = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <ErrorState
            title="Something went wrong"
            subtitle="An unexpected error occurred while rendering this page."
            onRetry={this.handleRetry}
          />
        </div>
      );
    }

    return this.props.children;
  }
}
