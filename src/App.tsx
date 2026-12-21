import { TaskManagerView } from './components/TaskManagerView';

export default function App() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
          <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            Gestor de Tarefas
          </span>

          <nav aria-label="Navegação principal" className="hidden sm:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#painel" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Painel
            </a>
            <a href="#tarefas" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Tarefas
            </a>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">
        <TaskManagerView />
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4 text-xs text-slate-500">
          <span>Gestor de Tarefas</span>
        </div>
      </footer>
    </div>
  );
}
