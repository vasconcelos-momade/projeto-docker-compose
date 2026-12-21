@extends('layouts.app')

@section('titulo', 'Painel — n-Lab')

@section('conteudo')
    @php
        $temFiltros = ($pesquisa !== '' || $estado !== 'todas' || $prioridade !== 'todas');
        $taxaConclusao = $resumo['total'] > 0 ? round(($resumo['concluidas'] / $resumo['total']) * 100) : 0;
    @endphp

    <div id="painel" class="space-y-6">
        <div class="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
                <h1 class="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Painel de Tarefas</h1>
                <p class="mt-1 text-sm text-slate-600">
                    Organize, acompanhe prioridades e conclua as suas tarefas diárias num único espaço.
                </p>
            </div>
        </div>

        {{-- Cartões compactos de estatísticas reais da base de dados MySQL --}}
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div class="rounded-xl border border-slate-200 bg-white p-5">
                <p class="text-xs font-medium text-slate-500">Total de tarefas</p>
                <p class="mt-2 text-3xl font-bold tracking-tight text-slate-900 tabular-nums">{{ $resumo['total'] }}</p>
            </div>
            <div class="rounded-xl border border-slate-200 bg-white p-5">
                <p class="text-xs font-medium text-slate-500">Pendentes</p>
                <p class="mt-2 text-3xl font-bold tracking-tight text-amber-700 tabular-nums">{{ $resumo['pendentes'] }}</p>
            </div>
            <div class="rounded-xl border border-slate-200 bg-white p-5">
                <p class="text-xs font-medium text-slate-500">Concluídas</p>
                <div class="mt-2 flex items-baseline justify-between gap-2">
                    <p class="text-3xl font-bold tracking-tight text-emerald-700 tabular-nums">{{ $resumo['concluidas'] }}</p>
                    <span class="text-xs font-medium text-slate-500 tabular-nums">{{ $taxaConclusao }}%</span>
                </div>
                <div class="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div class="h-full rounded-full bg-indigo-600" style="width: {{ $taxaConclusao }}%"></div>
                </div>
            </div>
        </div>

        {{-- Barra de pesquisa e filtros --}}
        <form id="tarefas" method="GET" action="{{ route('tarefas.index') }}" class="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3.5 lg:flex-row lg:items-center lg:justify-between">
            <div class="flex flex-1 gap-2">
                <label for="q" class="sr-only">Pesquisar</label>
                <input
                    type="search"
                    id="q"
                    name="q"
                    value="{{ $pesquisa }}"
                    placeholder="Pesquisar por título ou descrição..."
                    class="w-full min-h-[40px] rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                <button
                    type="submit"
                    class="min-h-[40px] rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                >
                    Pesquisar
                </button>
            </div>

            <div class="flex flex-wrap items-center gap-2.5">
                <label for="estado" class="sr-only">Filtrar por estado</label>
                <select
                    id="estado"
                    name="estado"
                    class="min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                    <option value="todas" @selected($estado === 'todas')>Todos os estados</option>
                    <option value="pendentes" @selected($estado === 'pendentes')>Pendente</option>
                    <option value="concluidas" @selected($estado === 'concluidas')>Concluída</option>
                </select>

                <label for="prioridade" class="sr-only">Filtrar por prioridade</label>
                <select
                    id="prioridade"
                    name="prioridade"
                    class="min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                    <option value="todas" @selected($prioridade === 'todas')>Todas as prioridades</option>
                    <option value="alta" @selected($prioridade === 'alta')>Alta</option>
                    <option value="media" @selected($prioridade === 'media')>Média</option>
                    <option value="baixa" @selected($prioridade === 'baixa')>Baixa</option>
                </select>

                @if ($temFiltros)
                    <a href="{{ route('tarefas.index') }}" class="text-xs font-medium text-indigo-700 hover:text-indigo-900 underline underline-offset-4 whitespace-nowrap shrink-0">
                        Limpar filtros
                    </a>
                @endif
            </div>
        </form>

        {{-- Lista de tarefas --}}
        @if ($tarefas->isEmpty())
            <div class="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center">
                <h2 class="text-base font-semibold text-slate-900">
                    {{ $temFiltros ? 'Sem resultados para a sua pesquisa' : 'Nenhuma tarefa encontrada.' }}
                </h2>
                <p class="mt-1.5 text-sm text-slate-500 max-w-md mx-auto">
                    {{ $temFiltros ? 'Nenhuma tarefa corresponde aos filtros aplicados. Experimente ajustar a pesquisa ou limpar os filtros.' : 'Crie a sua primeira tarefa.' }}
                </p>
                <div class="mt-6">
                    @if ($temFiltros)
                        <a href="{{ route('tarefas.index') }}" class="inline-flex min-h-[42px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50">
                            Limpar filtros
                        </a>
                    @else
                        <a
                            href="{{ route('tarefas.create') }}"
                            data-task-create
                            data-store-url="{{ route('tarefas.store') }}"
                            class="inline-flex min-h-[42px] items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                        >
                            Nova Tarefa
                        </a>
                    @endif
                </div>
            </div>
        @else
            {{-- Cartões para telemóvel --}}
            <div class="grid grid-cols-1 gap-3 md:hidden">
                @foreach ($tarefas as $tarefa)
                    <article class="rounded-xl border border-slate-200 bg-white p-4 {{ $tarefa->concluida ? 'opacity-80' : '' }}">
                        <div class="flex items-start gap-3">
                            <form method="POST" action="{{ route('tarefas.concluir', $tarefa) }}">
                                @csrf
                                @method('PATCH')
                                <button
                                    type="submit"
                                    title="{{ $tarefa->concluida ? 'Marcar como pendente' : 'Marcar como concluída' }}"
                                    aria-label="{{ $tarefa->concluida ? 'Marcar tarefa como pendente' : 'Marcar tarefa como concluída' }}"
                                    class="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-colors {{ $tarefa->concluida ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-300 bg-white text-transparent hover:border-indigo-500' }}"
                                >
                                    ✓
                                </button>
                            </form>

                            <div class="min-w-0 flex-1">
                                <a
                                    href="{{ route('tarefas.show', $tarefa) }}"
                                    data-task-view
                                    data-task-url="{{ route('tarefas.show', $tarefa) }}"
                                    class="text-base font-semibold leading-snug break-words hover:text-indigo-700 {{ $tarefa->concluida ? 'line-through text-slate-400' : 'text-slate-900' }}"
                                >
                                    {{ $tarefa->titulo }}
                                </a>
                                @if ($tarefa->descricao)
                                    <p class="mt-1 text-sm text-slate-600 leading-relaxed line-clamp-2 break-words">
                                        {{ $tarefa->descricao }}
                                    </p>
                                @endif
                                <div class="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                                    <span class="font-medium {{ $tarefa->concluida ? 'text-emerald-700' : 'text-amber-700' }}">
                                        {{ $tarefa->concluida ? 'Concluída' : 'Pendente' }}
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <span class="font-medium {{ $tarefa->prioridade === 'alta' ? 'text-red-700' : ($tarefa->prioridade === 'media' ? 'text-amber-700' : 'text-slate-600') }}">
                                        Prioridade {{ $tarefa->prioridade === 'alta' ? 'Alta' : ($tarefa->prioridade === 'media' ? 'Média' : 'Baixa') }}
                                    </span>
                                    @if ($tarefa->data_limite)
                                        <span aria-hidden="true">·</span>
                                        <span class="tabular-nums">{{ $tarefa->data_limite->format('d/m/Y') }}</span>
                                    @endif
                                </div>
                            </div>
                        </div>

                        <div class="mt-4 flex items-center justify-end gap-3 border-t border-slate-100 pt-3 text-xs font-medium">
                            <a
                                href="{{ route('tarefas.show', $tarefa) }}"
                                data-task-view
                                data-task-url="{{ route('tarefas.show', $tarefa) }}"
                                class="py-1.5 text-slate-700 hover:text-indigo-700"
                            >
                                Ver
                            </a>
                            <a
                                href="{{ route('tarefas.edit', $tarefa) }}"
                                data-task-edit
                                data-task-url="{{ route('tarefas.show', $tarefa) }}"
                                data-update-url="{{ route('tarefas.update', $tarefa) }}"
                                class="py-1.5 text-slate-700 hover:text-indigo-700"
                            >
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
                                <button type="submit" class="py-1.5 text-red-700 hover:text-red-900">
                                    Eliminar
                                </button>
                            </form>
                        </div>
                    </article>
                @endforeach
            </div>

            {{-- Tabela para tablet e computador --}}
            <div class="hidden md:block overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table class="w-full text-left border-collapse">
                    <thead>
                        <tr class="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                            <th class="px-4 py-3 w-14">Estado</th>
                            <th class="px-4 py-3">Tarefa</th>
                            <th class="px-4 py-3 w-28">Situação</th>
                            <th class="px-4 py-3 w-24">Prioridade</th>
                            <th class="px-4 py-3 w-28">Criada em</th>
                            <th class="px-4 py-3 w-28">Data limite</th>
                            <th class="px-4 py-3 w-44 text-right">Acções</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-200 text-sm">
                        @foreach ($tarefas as $tarefa)
                            <tr class="transition-colors hover:bg-indigo-50/30 {{ $tarefa->concluida ? 'bg-slate-50/40' : '' }}">
                                <td class="px-4 py-4 align-top">
                                    <form method="POST" action="{{ route('tarefas.concluir', $tarefa) }}">
                                        @csrf
                                        @method('PATCH')
                                        <button
                                            type="submit"
                                            title="{{ $tarefa->concluida ? 'Marcar como pendente' : 'Marcar como concluída' }}"
                                            aria-label="{{ $tarefa->concluida ? 'Marcar tarefa como pendente' : 'Marcar tarefa como concluída' }}"
                                            class="mt-0.5 flex h-5 w-5 items-center justify-center rounded-md border transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 {{ $tarefa->concluida ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-300 bg-white text-transparent hover:border-indigo-500' }}"
                                        >
                                            ✓
                                        </button>
                                    </form>
                                </td>
                                <td class="px-4 py-4 align-top max-w-md">
                                    <a
                                        href="{{ route('tarefas.show', $tarefa) }}"
                                        data-task-view
                                        data-task-url="{{ route('tarefas.show', $tarefa) }}"
                                        class="font-semibold hover:text-indigo-700 transition-colors {{ $tarefa->concluida ? 'line-through text-slate-400' : 'text-slate-900' }}"
                                    >
                                        {{ $tarefa->titulo }}
                                    </a>
                                    @if ($tarefa->descricao)
                                        <p class="mt-0.5 text-xs text-slate-500 leading-relaxed line-clamp-2">
                                            {{ $tarefa->descricao }}
                                        </p>
                                    @endif
                                </td>
                                <td class="px-4 py-4 align-top text-xs font-medium whitespace-nowrap {{ $tarefa->concluida ? 'text-emerald-700' : 'text-amber-700' }}">
                                    {{ $tarefa->concluida ? 'Concluída' : 'Pendente' }}
                                </td>
                                <td class="px-4 py-4 align-top text-xs font-medium whitespace-nowrap">
                                    @if ($tarefa->prioridade === 'alta')
                                        <span class="text-red-700">Alta</span>
                                    @elseif ($tarefa->prioridade === 'media')
                                        <span class="text-amber-700">Média</span>
                                    @else
                                        <span class="text-slate-600">Baixa</span>
                                    @endif
                                </td>
                                <td class="px-4 py-4 align-top text-xs text-slate-600 tabular-nums whitespace-nowrap">
                                    {{ $tarefa->created_at ? $tarefa->created_at->format('d/m/Y') : '—' }}
                                </td>
                                <td class="px-4 py-4 align-top text-xs text-slate-600 tabular-nums whitespace-nowrap">
                                    {{ $tarefa->data_limite ? $tarefa->data_limite->format('d/m/Y') : '—' }}
                                </td>
                                <td class="px-4 py-4 align-top text-right whitespace-nowrap">
                                    <div class="inline-flex items-center gap-3 text-xs font-medium">
                                        <a
                                            href="{{ route('tarefas.show', $tarefa) }}"
                                            data-task-view
                                            data-task-url="{{ route('tarefas.show', $tarefa) }}"
                                            title="Ver detalhes"
                                            class="text-slate-600 hover:text-indigo-700 hover:underline"
                                        >
                                            Ver
                                        </a>
                                        <a
                                            href="{{ route('tarefas.edit', $tarefa) }}"
                                            data-task-edit
                                            data-task-url="{{ route('tarefas.show', $tarefa) }}"
                                            data-update-url="{{ route('tarefas.update', $tarefa) }}"
                                            title="Editar tarefa"
                                            class="text-slate-700 hover:text-indigo-700 hover:underline"
                                        >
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
                                            <button type="submit" title="Eliminar tarefa" class="text-red-700 hover:text-red-900 hover:underline">
                                                Eliminar
                                            </button>
                                        </form>
                                    </div>
                                </td>
                            </tr>
                        @endforeach
                    </tbody>
                </table>
            </div>
        @endif

        @if ($tarefas->hasPages())
            <div class="pt-2">
                {{ $tarefas->links() }}
            </div>
        @endif
    </div>

    {{-- Modal de criação e edição de tarefa --}}
    <div
        id="task-form-modal"
        class="hidden fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[1px]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-form-heading"
    >
        <div class="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div class="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <div>
                    <h2 id="task-form-heading" class="text-lg font-bold text-slate-900">Nova Tarefa</h2>
                    <p id="task-form-subtitle" class="mt-0.5 text-xs text-slate-500">Preencha os dados para criar uma nova tarefa.</p>
                </div>
                <button
                    type="button"
                    data-task-form-close
                    aria-label="Fechar janela"
                    class="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                    ✕
                </button>
            </div>

            <form id="task-modal-form" method="POST" action="{{ route('tarefas.store') }}" novalidate class="mt-5 space-y-5">
                @csrf
                <input type="hidden" name="_method" id="task-form-method" value="POST">

                <div id="task-form-error" role="alert" class="hidden rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"></div>

                <div class="space-y-4">
                    <div>
                        <label for="modal-titulo" class="block text-sm font-medium text-slate-800">
                            Título <span class="text-red-600">*</span>
                        </label>
                        <input
                            type="text"
                            id="modal-titulo"
                            name="titulo"
                            maxlength="140"
                            placeholder="Indique o título da tarefa"
                            class="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                        >
                        <p id="error-modal-titulo" class="hidden mt-1 text-xs font-medium text-red-700"></p>
                    </div>

                    <div>
                        <label for="modal-descricao" class="block text-sm font-medium text-slate-800">
                            Descrição <span class="text-xs font-normal text-slate-400">(opcional)</span>
                        </label>
                        <textarea
                            id="modal-descricao"
                            name="descricao"
                            rows="3"
                            maxlength="1000"
                            placeholder="Adicione notas ou passos necessários..."
                            class="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                        ></textarea>
                        <p id="error-modal-descricao" class="hidden mt-1 text-xs font-medium text-red-700"></p>
                    </div>
                </div>

                <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 border-t border-slate-100 pt-4">
                    <div>
                        <label for="modal-prioridade" class="block text-sm font-medium text-slate-800">Prioridade</label>
                        <select
                            id="modal-prioridade"
                            name="prioridade"
                            class="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                        >
                            <option value="baixa">Baixa</option>
                            <option value="media" selected>Média</option>
                            <option value="alta">Alta</option>
                        </select>
                        <p id="error-modal-prioridade" class="hidden mt-1 text-xs font-medium text-red-700"></p>
                    </div>

                    <div>
                        <label for="modal-data-limite" class="block text-sm font-medium text-slate-800">
                            Data limite <span class="text-xs font-normal text-slate-400">(opcional)</span>
                        </label>
                        <input
                            type="date"
                            id="modal-data-limite"
                            name="data_limite"
                            class="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                        >
                        <p id="error-modal-data_limite" class="hidden mt-1 text-xs font-medium text-red-700"></p>
                    </div>
                </div>

                <label id="modal-concluida-wrap" class="hidden min-h-[40px] items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-medium text-slate-800 select-none cursor-pointer">
                    <input
                        type="checkbox"
                        id="modal-concluida"
                        name="concluida"
                        value="1"
                        class="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
                    >
                    Marcar tarefa como concluída
                </label>

                <div class="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end border-t border-slate-100 pt-4">
                    <button
                        type="button"
                        data-task-form-close
                        class="min-h-[42px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                        Cancelar
                    </button>
                    <button
                        type="submit"
                        id="task-form-submit"
                        class="min-h-[42px] rounded-lg bg-indigo-600 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60 transition-colors"
                    >
                        Guardar
                    </button>
                </div>
            </form>
        </div>
    </div>

    {{-- Modal de detalhes da tarefa --}}
    <div
        id="task-detail-modal"
        class="hidden fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[1px]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-detail-title"
    >
        <div class="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div class="flex items-start justify-between gap-4">
                <div class="min-w-0">
                    <p id="task-detail-meta" class="text-xs font-medium text-slate-500"></p>
                    <h2 id="task-detail-title" class="mt-1.5 text-xl font-bold text-slate-900 break-words"></h2>
                </div>
                <button
                    type="button"
                    data-task-close
                    aria-label="Fechar"
                    class="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                    ✕
                </button>
            </div>

            <div id="task-detail-error" class="hidden mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"></div>

            <div id="task-detail-loading" class="hidden mt-4 text-sm text-slate-500">
                A carregar detalhes da tarefa...
            </div>

            <div id="task-detail-content" class="mt-5 space-y-5">
                <div>
                    <p class="text-xs font-medium text-slate-500">Descrição</p>
                    <p id="task-detail-description" class="mt-1.5 text-sm text-slate-700 leading-relaxed whitespace-pre-line break-words"></p>
                </div>

                <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 border-t border-slate-200 pt-4 text-xs">
                    <div>
                        <p class="font-medium text-slate-500">Criada em</p>
                        <p id="task-detail-created" class="mt-1 text-sm text-slate-900 tabular-nums"></p>
                    </div>
                    <div>
                        <p class="font-medium text-slate-500">Data limite</p>
                        <p id="task-detail-due" class="mt-1 text-sm text-slate-900 tabular-nums"></p>
                    </div>
                    <div id="task-detail-completed-wrap" class="hidden sm:col-span-2">
                        <p class="font-medium text-slate-500">Concluída em</p>
                        <p id="task-detail-completed" class="mt-1 text-sm text-emerald-700 tabular-nums"></p>
                    </div>
                </div>
            </div>

            <div class="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end border-t border-slate-200 pt-4">
                <button
                    type="button"
                    data-task-close
                    class="min-h-[42px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                    Fechar
                </button>
                <a
                    id="task-detail-edit-link"
                    href="#"
                    class="inline-flex min-h-[42px] items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                >
                    Editar Tarefa
                </a>
            </div>
        </div>
    </div>
@endsection
