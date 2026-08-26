import { Component } from 'react';
import { ServerErrorPage } from './ErrorPages';

/**
 * Top-level safety net: any uncaught render error in the route tree shows a
 * friendly branded screen instead of a white page.
 */
class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    // Keep a console trace for debugging without crashing the UI.
    console.error('Unhandled UI error:', error, errorInfo);
  }

  handleRetry = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return <ServerErrorPage onRetry={this.handleRetry} />;
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
