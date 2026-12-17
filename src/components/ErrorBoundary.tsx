import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Ocurrió un inconveniente inesperado.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary capturó un error:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, message: '' });
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#11161D] text-[#ECF2F6] flex items-center justify-center p-6">
          <div className="w-full max-w-md surface-card rounded-3xl p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#ECF2F6]">
              Tomemos una pausa breve
            </h2>
            <p className="text-sm text-[#95A5B5] leading-relaxed">
              Algo se trabó recién en la pantalla. Podés volver a cargar la vista sin perder tu ritmo.
            </p>
            {this.state.message && (
              <p className="text-xs text-[#95A5B5]/85 surface-inset rounded-xl p-3 break-words">
                {this.state.message}
              </p>
            )}
            <button
              type="button"
              onClick={this.handleReset}
              className="w-full min-h-[44px] px-5 py-3 rounded-xl bg-gradient-to-r from-[#4EA89E] to-[#3E948A] text-[#11161D] font-semibold text-sm hover:brightness-105 transition-all cursor-pointer"
            >
              Volver a intentar
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
