@extends('layouts.app')

@section('titulo', 'Painel — Gestor de Tarefas')

@section('conteudo')
    <div class="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
            <h1 class="text-2xl font-bold tracking-tight text-slate-900">Painel</h1>
            <p class="mt-1 text-sm text-slate-600">
                Organize, acompanhe e conclua as suas tarefas diárias num único espaço.
            </p>
        </div>

        <a
            href="{{ route('tarefas.create') }}"
            class="inline-flex items-center justify-center rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
        >
            Nova tarefa
        </a>
    </div>

    {{-- Estatísticas calculadas directamente no MySQL --}}
    <div class="mb-6 grid grid-cols-1 sm:grid-cols-3 border border-slate-200 rounded-lg bg-white divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div class="px-5 py-4">
            <p class="text-xs font-medium text-slate-500">Total de tarefas</p>
            <p class="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">{{ $resumo['total'] }}</p>
        </div>
        <div class="px-5 py-4">
            <p class="text-xs font-medium text-slate-500">Pendentes</p>
            <p class="mt-1 text-2xl font-semibold text-amber-700 tabular-nums">{{ $resumo['pendentes'] }}</p>
        </div>
        <div class="px-5 py-4">
            <p class="text-xs font-medium text-slate-500">Concluídas</p>
            <p class="mt-1 text-2xl font-semibold text-emerald-700 tabular-nums">{{ $resumo['concluidas'] }}</p>
        </div>
    </div>

    {{-- Pesquisa e filtros --}}
    <form method="GET" action="{{ route('tarefas.index') }}" class="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div class="flex-1">
            <label for="q" class="sr-only">Pesquisar</label>
            <input
                type="search"
                id="q"
                name="q"
                value="{{ $pesquisa }}"
                placeholder="Pesquisar por título ou descrição..."
                class="w-full rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            >
        </div>

        <div class="flex flex-wrap items-center gap-2">
            <label for="estado" class="sr-only">Filtrar por estado</label>
            <select
                id="estado"
                name="estado"
                class="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-slate-900 focus:outline-none"
            >
                <option value="todas" @selected($estado === 'todas')>Todos os estados</option>
                <option value="pendentes" @selected($estado === 'pendentes')>Pendente</option>
                <option value="concluidas" @selected($estado === 'concluidas')>Concluída</option>
            </select>

            <label for="prioridade" class="sr-only">Filtrar por prioridade</label>
            <select
                id="prioridade"
                name="prioridade"
                class="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-slate-900 focus:outline-none"
            >
                <option value="todas" @selected($prioridade === 'todas')>Todas as prioridades</option>
                <option value="alta" @selected($prioridade === 'alta')>Alta</option>
                <option value="media" @selected($prioridade === 'media')>Média</option>
                <option value="baixa" @selected($prioridade === 'baixa')>Baixa</option>
            </select>

            <button
                type="submit"
                class="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
                Pesquisar
            </button>
        </div>
    </form>

    {{-- Tabela de tarefas --}}
    <div class="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        @if ($tarefas->isEmpty())
            <div class="px-6 py-14 text-center">
                <p class="text-sm font-semibold text-slate-900">Nenhuma tarefa encontrada.</p>
                <p class="mt-1 text-sm text-slate-500">Crie a sua primeira tarefa.</p>
                <a href="{{ route('tarefas.create') }}" class="mt-5 inline-block rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">
                    Nova tarefa
                </a>
            </div>
        @else
            <table class="w-full text-left border-collapse">
                <thead>
                    <tr class="border-b border-slate-200 text-xs font-medium text-slate-500">
                        <th class="px-4 py-3 w-12">Estado</th>
                        <th class="px-4 py-3">Tarefas</th>
                        <th class="px-4 py-3 w-24">Prioridade</th>
                        <th class="px-4 py-3 w-28">Criada em</th>
                        <th class="px-4 py-3 w-28">Data limite</th>
                        <th class="px-4 py-3 w-48 text-right">Acções</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-slate-200 text-sm">
                    @foreach ($tarefas as $tarefa)
                        <tr class="hover:bg-slate-50 transition-colors">
                            <td class="px-4 py-3.5 align-top">
                                <form method="POST" action="{{ route('tarefas.concluir', $tarefa) }}">
                                    @csrf
                                    @method('PATCH')
                                    <button
                                        type="submit"
                                        title="{{ $tarefa->concluida ? 'Marcar como pendente' : 'Marcar como concluída' }}"
                                        aria-label="{{ $tarefa->concluida ? 'Marcar tarefa como pendente' : 'Marcar tarefa como concluída' }}"
                                        class="mt-0.5 flex h-5 w-5 items-center justify-center rounded border transition-colors {{ $tarefa->concluida ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-300 bg-white text-transparent hover:border-slate-500' }}"
                                    >
                                        ✓
                                    </button>
                                </form>
                            </td>
                            <td class="px-4 py-3.5 align-top">
                                <a
                                    href="{{ route('tarefas.show', $tarefa) }}"
                                    data-task-view
                                    data-task-url="{{ route('tarefas.show', $tarefa) }}"
                                    class="font-medium hover:underline underline-offset-2 {{ $tarefa->concluida ? 'line-through text-slate-400' : 'text-slate-900' }}"
                                >
                                    {{ $tarefa->titulo }}
                                </a>
                                @if ($tarefa->descricao)
                                    <p class="mt-0.5 text-xs text-slate-500 leading-relaxed">
                                        {{ $tarefa->descricao }}
                                    </p>
                                @endif
                            </td>
                            <td class="px-4 py-3.5 align-top text-xs font-medium whitespace-nowrap">
                                @if ($tarefa->prioridade === 'alta')
                                    <span class="text-red-700">Alta</span>
                                @elseif ($tarefa->prioridade === 'media')
                                    <span class="text-amber-700">Média</span>
                                @else
                                    <span class="text-slate-600">Baixa</span>
                                @endif
                            </td>
                            <td class="px-4 py-3.5 align-top text-xs text-slate-600 tabular-nums whitespace-nowrap">
                                {{ $tarefa->created_at ? $tarefa->created_at->format('d/m/Y') : '—' }}
                            </td>
                            <td class="px-4 py-3.5 align-top text-xs text-slate-600 tabular-nums whitespace-nowrap">
                                {{ $tarefa->data_limite ? $tarefa->data_limite->format('d/m/Y') : '—' }}
                            </td>
                            <td class="px-4 py-3.5 align-top text-right whitespace-nowrap">
                                <div class="inline-flex items-center gap-3 text-xs font-medium">
                                    <a
                                        href="{{ route('tarefas.show', $tarefa) }}"
                                        data-task-view
                                        data-task-url="{{ route('tarefas.show', $tarefa) }}"
                                        class="text-slate-600 hover:text-slate-900 hover:underline"
                                    >
                                        Ver
                                    </a>
                                    <a href="{{ route('tarefas.edit', $tarefa) }}" class="text-slate-700 hover:text-slate-900 hover:underline">
                                        Editar
                                    </a>
                                    <form
                                        method="POST"
                                        action="{{ route('tarefas.destroy', $tarefa) }}"
                                        data-confirm-delete="{{ $tarefa->titulo }}"
                                        class="inline"
                                    >
                                        @csrf
                                        @method('DELETE')
                                        <button type="submit" class="text-red-700 hover:text-red-900 hover:underline">
                                            Eliminar
                                        </button>
                                    </form>
                                </div>
                            </td>
                        </tr>
                    @endforeach
                </tbody>
            </table>
        @endif
    </div>

    @if ($tarefas->hasPages())
        <div class="mt-6">
            {{ $tarefas->links() }}
        </div>
    @endif

    {{-- Modal de detalhes da tarefa (carregado via Laravel GET /tarefas/{id}) --}}
    <div
        id="task-detail-modal"
        class="hidden fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-detail-title"
    >
        <div class="w-full max-w-lg rounded-lg border border-slate-200 bg-white p-6 shadow-lg">
            <div class="flex items-start justify-between gap-4">
                <div>
                    <p id="task-detail-meta" class="text-xs font-medium text-slate-500"></p>
                    <h2 id="task-detail-title" class="mt-1 text-lg font-semibold text-slate-900"></h2>
                </div>
                <button
                    type="button"
                    data-task-close
                    aria-label="Fechar"
                    class="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                    ✕
                </button>
            </div>

            <div id="task-detail-error" class="hidden mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"></div>

            <div id="task-detail-loading" class="hidden mt-4 text-sm text-slate-500">
                A carregar detalhes da tarefa...
            </div>

            <div id="task-detail-content" class="mt-4 space-y-4">
                <div>
                    <p class="text-xs font-medium text-slate-500">Descrição</p>
                    <p id="task-detail-description" class="mt-1 text-sm text-slate-700 leading-relaxed whitespace-pre-line"></p>
                </div>

                <div class="grid grid-cols-2 gap-4 border-t border-slate-200 pt-4 text-xs">
                    <div>
                        <p class="font-medium text-slate-500">Criada em</p>
                        <p id="task-detail-created" class="mt-1 text-slate-900 tabular-nums"></p>
                    </div>
                    <div>
                        <p class="font-medium text-slate-500">Data limite</p>
                        <p id="task-detail-due" class="mt-1 text-slate-900 tabular-nums"></p>
                    </div>
                    <div id="task-detail-completed-wrap" class="hidden col-span-2">
                        <p class="font-medium text-slate-500">Concluída em</p>
                        <p id="task-detail-completed" class="mt-1 text-emerald-700 tabular-nums"></p>
                    </div>
                </div>
            </div>

            <div class="mt-6 flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
                <button
                    type="button"
                    data-task-close
                    class="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                    Cancelar
                </button>
                <a
                    id="task-detail-edit-link"
                    href="#"
                    class="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
                >
                    Editar tarefa
                </a>
            </div>
        </div>
    </div>
@endsection
