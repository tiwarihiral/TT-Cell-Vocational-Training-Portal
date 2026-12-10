import React from 'react';
import { Box, Typography, Button } from '@mui/material';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '80vh', p: 3, textAlign: 'center' }}>
          <Box sx={{ fontSize: 64, mb: 2 }}>⚠️</Box>
          <Typography variant="h5" sx={{ fontWeight: 800, mb: 1, color: '#222' }}>Something went wrong</Typography>
          <Typography variant="body2" sx={{ color: '#666', mb: 3, maxWidth: 450 }}>
            An unexpected error occurred while rendering this page.
          </Typography>
          <Button variant="contained" onClick={this.handleReset} sx={{ background: '#4B5D3A', '&:hover': { background: '#3D4A2F' } }}>
            Go to Home Page
          </Button>
        </Box>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
