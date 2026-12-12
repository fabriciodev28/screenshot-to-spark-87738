import { Component, Suspense, type ReactNode } from 'react';
import { ClientOnly } from '@tanstack/react-router';
import { QueryErrorResetBoundary } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';

class ApiErrorBoundary extends Component<{ children: ReactNode; onReset: () => void }, { error: Error | null }> {
  override state: { error: Error | null } = { error: null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  override render() {
    if (this.state.error) return <section className="empty" role="alert"><h2>Não foi possível carregar os dados</h2><p className="my-4">{this.state.error.message}</p><Button variant="outline" onClick={() => { this.props.onReset(); this.setState({ error: null }); }}>Tentar novamente</Button></section>;
    return this.props.children;
  }
}
export function ApiPage({ children }: { children: ReactNode }) {
  const loading = <div className="empty" role="status">Carregando dados…</div>;
  return <ClientOnly fallback={loading}><QueryErrorResetBoundary>{({ reset }) => <ApiErrorBoundary onReset={reset}><Suspense fallback={loading}>{children}</Suspense></ApiErrorBoundary>}</QueryErrorResetBoundary></ClientOnly>;
}
