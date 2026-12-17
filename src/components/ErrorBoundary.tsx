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
        <div className="min-h-screen bg-[#14191F] text-[#E6ECEF] flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-3xl bg-[#1E2630] border border-[#2A3441] p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#E6ECEF]">
              Tomemos una pausa breve
            </h2>
            <p className="text-sm text-[#9AA7B2] leading-relaxed">
              Algo se trabó recién en la pantalla. Podés volver a cargar la vista sin perder tu ritmo.
            </p>
            {this.state.message && (
              <p className="text-xs text-[#9AA7B2]/80 bg-[#14191F] rounded-xl p-3 border border-[#2A3441] break-words">
                {this.state.message}
              </p>
            )}
            <button
              type="button"
              onClick={this.handleReset}
              className="w-full min-h-[44px] px-5 py-3 rounded-xl bg-[#6B9E88] text-[#14191F] font-medium text-sm hover:bg-[#78AD96] transition-colors cursor-pointer"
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
