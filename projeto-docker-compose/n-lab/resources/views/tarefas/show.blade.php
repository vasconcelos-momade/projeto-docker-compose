@extends('layouts.app')

@section('titulo', 'Detalhes da Tarefa — n-Lab')

@section('conteudo')
    <div class="max-w-2xl mx-auto">
        <div class="mb-6">
            <a href="{{ route('tarefas.index') }}" class="text-xs font-medium text-indigo-700 hover:text-indigo-900">
                ← Voltar ao painel
            </a>
            <p class="mt-3 text-xs font-medium text-slate-500">
                <span class="{{ $tarefa->concluida ? 'text-emerald-700' : 'text-amber-700' }}">
                    {{ $tarefa->concluida ? 'Concluída' : 'Pendente' }}
                </span>
                <span aria-hidden="true"> · </span>
                Prioridade
                @if ($tarefa->prioridade === 'alta')
                    <span class="text-red-700">Alta</span>
                @elseif ($tarefa->prioridade === 'media')
                    <span class="text-amber-700">Média</span>
                @else
                    <span class="text-slate-600">Baixa</span>
                @endif
            </p>
            <h1 class="mt-1 text-2xl font-bold tracking-tight text-slate-900 break-words">
                {{ $tarefa->titulo }}
            </h1>
        </div>

        <div class="rounded-xl border border-slate-200 bg-white p-6 space-y-6">
            <div>
                <h2 class="text-xs font-medium text-slate-500">Descrição</h2>
                <p class="mt-1.5 text-sm text-slate-700 leading-relaxed whitespace-pre-line break-words">
                    {{ $tarefa->descricao ?: 'Sem descrição adicional.' }}
                </p>
            </div>

            <div class="grid grid-cols-1 gap-4 border-t border-slate-200 pt-5 sm:grid-cols-2 text-xs">
                <div>
                    <p class="font-medium text-slate-500">Criada em</p>
                    <p class="mt-1 text-sm text-slate-900 tabular-nums">
                        {{ $tarefa->created_at ? $tarefa->created_at->format('d/m/Y H:i') : '—' }}
                    </p>
                </div>
                <div>
                    <p class="font-medium text-slate-500">Data limite</p>
                    <p class="mt-1 text-sm text-slate-900 tabular-nums">
                        {{ $tarefa->data_limite ? $tarefa->data_limite->format('d/m/Y') : '—' }}
                    </p>
                </div>
                <div>
                    <p class="font-medium text-slate-500">Última actualização</p>
                    <p class="mt-1 text-sm text-slate-900 tabular-nums">
                        {{ $tarefa->updated_at ? $tarefa->updated_at->format('d/m/Y H:i') : '—' }}
                    </p>
                </div>
                @if ($tarefa->concluida && $tarefa->concluida_em)
                    <div>
                        <p class="font-medium text-slate-500">Concluída em</p>
                        <p class="mt-1 text-sm text-emerald-700 tabular-nums">
                            {{ $tarefa->concluida_em->format('d/m/Y H:i') }}
                        </p>
                    </div>
                @endif
            </div>

            <div class="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between border-t border-slate-200 pt-5">
                <form method="POST" action="{{ route('tarefas.concluir', $tarefa) }}">
                    @csrf
                    @method('PATCH')
                    <button
                        type="submit"
                        class="w-full sm:w-auto min-h-[42px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
                    >
                        {{ $tarefa->concluida ? 'Marcar como pendente' : 'Marcar como concluída' }}
                    </button>
                </form>

                <div class="flex items-center gap-2">
                    <a
                        href="{{ route('tarefas.edit', $tarefa) }}"
                        class="flex-1 sm:flex-none inline-flex min-h-[42px] items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                    >
                        Editar Tarefa
                    </a>
                    <form
                        method="POST"
                        action="{{ route('tarefas.destroy', $tarefa) }}"
                        data-confirm-delete="{{ $tarefa->titulo }}"
                        class="flex-1 sm:flex-none"
                    >
                        @csrf
                        @method('DELETE')
                        <button
                            type="submit"
                            class="w-full min-h-[42px] rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
                        >
                            Eliminar
                        </button>
                    </form>
                </div>
            </div>
        </div>
    </div>
@endsection
