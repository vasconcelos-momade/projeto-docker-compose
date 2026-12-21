@extends('layouts.app')

@section('titulo', 'Nova Tarefa — n-Lab')

@section('conteudo')
    <div class="max-w-xl mx-auto">
        <div class="mb-6">
            <a href="{{ route('tarefas.index') }}" class="text-xs font-medium text-indigo-700 hover:text-indigo-900">
                ← Voltar ao painel
            </a>
            <h1 class="mt-2 text-2xl font-bold tracking-tight text-slate-900">Nova Tarefa</h1>
            <p class="mt-1 text-sm text-slate-600">Registe uma nova tarefa e defina a prioridade e a data limite.</p>
        </div>

        <form method="POST" action="{{ route('tarefas.store') }}" class="space-y-5 rounded-xl border border-slate-200 bg-white p-6">
            @csrf

            <div>
                <label for="titulo" class="block text-sm font-medium text-slate-800">
                    Título <span class="text-red-600">*</span>
                </label>
                <input
                    type="text"
                    id="titulo"
                    name="titulo"
                    value="{{ old('titulo') }}"
                    required
                    maxlength="140"
                    placeholder="Indique o título da tarefa"
                    class="mt-1.5 w-full min-h-[42px] rounded-lg border px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 {{ $errors->has('titulo') ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20' : 'border-slate-300 focus:border-indigo-600 focus:ring-indigo-500/20' }}"
                >
                @error('titulo')
                    <p class="mt-1 text-xs font-medium text-red-700">{{ $message }}</p>
                @enderror
            </div>

            <div>
                <label for="descricao" class="block text-sm font-medium text-slate-800">
                    Descrição <span class="text-xs font-normal text-slate-400">(opcional)</span>
                </label>
                <textarea
                    id="descricao"
                    name="descricao"
                    rows="3"
                    maxlength="1000"
                    placeholder="Adicione notas ou passos necessários..."
                    class="mt-1.5 w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 {{ $errors->has('descricao') ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20' : 'border-slate-300 focus:border-indigo-600 focus:ring-indigo-500/20' }}"
                >{{ old('descricao') }}</textarea>
                @error('descricao')
                    <p class="mt-1 text-xs font-medium text-red-700">{{ $message }}</p>
                @enderror
            </div>

            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 border-t border-slate-100 pt-4">
                <div>
                    <label for="prioridade" class="block text-sm font-medium text-slate-800">Prioridade</label>
                    <select
                        id="prioridade"
                        name="prioridade"
                        class="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    >
                        <option value="baixa" @selected(old('prioridade') === 'baixa')>Baixa</option>
                        <option value="media" @selected(old('prioridade', 'media') === 'media')>Média</option>
                        <option value="alta" @selected(old('prioridade') === 'alta')>Alta</option>
                    </select>
                    @error('prioridade')
                        <p class="mt-1 text-xs font-medium text-red-700">{{ $message }}</p>
                    @enderror
                </div>

                <div>
                    <label for="data_limite" class="block text-sm font-medium text-slate-800">
                        Data limite <span class="text-xs font-normal text-slate-400">(opcional)</span>
                    </label>
                    <input
                        type="date"
                        id="data_limite"
                        name="data_limite"
                        value="{{ old('data_limite') }}"
                        class="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    >
                    @error('data_limite')
                        <p class="mt-1 text-xs font-medium text-red-700">{{ $message }}</p>
                    @enderror
                </div>
            </div>

            <div class="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end border-t border-slate-100 pt-4">
                <a href="{{ route('tarefas.index') }}" class="inline-flex min-h-[42px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                    Cancelar
                </a>
                <button type="submit" class="inline-flex min-h-[42px] items-center justify-center rounded-lg bg-indigo-600 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-700">
                    Guardar
                </button>
            </div>
        </form>
    </div>
@endsection
