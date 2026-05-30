import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div
          style={{
            minHeight: '100vh',
            background: '#0B0B0C',
            color: '#F3F4F6',
            padding: 24,
            fontFamily: 'system-ui, sans-serif',
          }}
        >
          <h1 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Band TJ</h1>
          <p style={{ color: '#9CA3AF', fontSize: 14, marginBottom: 16 }}>
            Не удалось загрузить приложение. Обновите страницу или откройте ссылку через порт 8000.
          </p>
          <pre
            style={{
              fontSize: 11,
              color: '#fca5a5',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
              background: '#121214',
              padding: 12,
              borderRadius: 8,
            }}
          >
            {String(this.state.error?.message || this.state.error)}
          </pre>
        </div>
      );
    }
    return this.props.children;
  }
}
