import { useState } from 'react';
import { Plus } from 'lucide-react';
import { TaskManagerView } from './components/TaskManagerView';

export default function App() {
  const [createModalSignal, setCreateModalSignal] = useState(0);

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f7fb] text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6 py-3">
          <a
            href="#painel"
            className="text-lg font-bold tracking-tight text-indigo-700 whitespace-nowrap shrink-0 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-600"
          >
            n-Lab
          </a>

          <nav
            aria-label="Navegação principal"
            className="hidden sm:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <a
              href="#painel"
              className="py-1 hover:text-indigo-700 transition-colors whitespace-nowrap shrink-0 border-b-2 border-transparent hover:border-indigo-200"
            >
              Painel
            </a>
            <a
              href="#tarefas"
              className="py-1 hover:text-indigo-700 transition-colors whitespace-nowrap shrink-0 border-b-2 border-transparent hover:border-indigo-200"
            >
              Tarefas
            </a>
          </nav>

          <button
            type="button"
            onClick={() => setCreateModalSignal((n) => n + 1)}
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 sm:px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-indigo-700 active:bg-indigo-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Nova Tarefa</span>
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 py-6 sm:py-8">
        <TaskManagerView createModalSignal={createModalSignal} />
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 sm:flex-row sm:items-center sm:justify-between px-4 sm:px-6 py-4 text-xs text-slate-500">
          <span className="font-medium text-slate-600">n-Lab</span>
          <span>Gestão de Tarefas</span>
        </div>
      </footer>
    </div>
  );
}
