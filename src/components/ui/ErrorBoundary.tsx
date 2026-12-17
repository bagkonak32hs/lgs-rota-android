import { Component, type ReactNode } from 'react'
import { RefreshCw } from 'lucide-react'

interface Props { children: ReactNode }
interface State { error: Error | null }

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 p-6 text-center">
          <div className="w-14 h-14 rounded-2xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center text-red-500 text-2xl">
            ⚠️
          </div>
          <div>
            <p className="font-bold text-[var(--text-primary)]">Bir hata oluştu</p>
            <p className="text-sm text-[var(--text-muted)] mt-1 max-w-xs">
              {this.state.error.message}
            </p>
          </div>
          <button
            onClick={() => { this.setState({ error: null }); window.location.reload() }}
            className="flex items-center gap-2 text-sm font-semibold text-[var(--color-primary)] hover:underline"
          >
            <RefreshCw size={14} />
            Sayfayı yenile
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
