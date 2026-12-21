@extends('layouts.app')

@section('titulo', 'Nova tarefa — Gestor de Tarefas')

@section('conteudo')
    <div class="max-w-xl">
        <div class="mb-6">
            <a href="{{ route('tarefas.index') }}" class="text-xs font-medium text-slate-500 hover:text-slate-800">
                ← Voltar ao painel
            </a>
            <h1 class="mt-2 text-2xl font-bold tracking-tight text-slate-900">Nova tarefa</h1>
            <p class="mt-1 text-sm text-slate-600">Registe uma nova tarefa e defina a prioridade e a data limite.</p>
        </div>

        <form method="POST" action="{{ route('tarefas.store') }}" class="space-y-5 rounded-lg border border-slate-200 bg-white p-6">
            @csrf

            <div>
                <label for="titulo" class="block text-sm font-medium text-slate-800">Título</label>
                <input
                    type="text"
                    id="titulo"
                    name="titulo"
                    value="{{ old('titulo') }}"
                    required
                    maxlength="140"
                    placeholder="Indique o título da tarefa"
                    class="mt-1.5 w-full rounded-md border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                >
            </div>

            <div>
                <label for="descricao" class="block text-sm font-medium text-slate-800">Descrição (opcional)</label>
                <textarea
                    id="descricao"
                    name="descricao"
                    rows="3"
                    maxlength="1000"
                    placeholder="Adicione notas ou passos necessários..."
                    class="mt-1.5 w-full rounded-md border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                >{{ old('descricao') }}</textarea>
            </div>

            <div class="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                    <label for="prioridade" class="block text-sm font-medium text-slate-800">Prioridade</label>
                    <select
                        id="prioridade"
                        name="prioridade"
                        class="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                    >
                        <option value="baixa" @selected(old('prioridade') === 'baixa')>Baixa</option>
                        <option value="media" @selected(old('prioridade', 'media') === 'media')>Média</option>
                        <option value="alta" @selected(old('prioridade') === 'alta')>Alta</option>
                    </select>
                </div>

                <div>
                    <label for="data_limite" class="block text-sm font-medium text-slate-800">Data limite (opcional)</label>
                    <input
                        type="date"
                        id="data_limite"
                        name="data_limite"
                        value="{{ old('data_limite') }}"
                        class="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                    >
                </div>
            </div>

            <div class="flex items-center justify-end gap-3 pt-2">
                <a href="{{ route('tarefas.index') }}" class="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                    Cancelar
                </a>
                <button type="submit" class="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">
                    Guardar
                </button>
            </div>
        </form>
    </div>
@endsection
