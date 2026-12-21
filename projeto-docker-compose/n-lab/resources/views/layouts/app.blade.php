<!DOCTYPE html>
<html lang="pt">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>@yield('titulo', 'n-Lab — Gestão de Tarefas')</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@600;700&family=Public+Sans:wght@400;500;600&display=swap" rel="stylesheet">
    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body class="min-h-screen flex flex-col bg-[#f6f7fb] text-slate-900 antialiased">
    <header class="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur-xs">
        <div class="mx-auto flex max-w-6xl items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6 py-3">
            <a
                href="{{ route('tarefas.index') }}"
                class="text-lg font-bold tracking-tight text-indigo-700 whitespace-nowrap shrink-0 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-600"
            >
                n-Lab
            </a>

            <nav aria-label="Navegação principal" class="hidden sm:flex items-center gap-6 text-sm font-medium text-slate-600">
                <a href="{{ route('tarefas.index') }}" class="py-1 hover:text-indigo-700 transition-colors whitespace-nowrap shrink-0 border-b-2 border-transparent hover:border-indigo-200">
                    Painel
                </a>
                <a href="{{ route('tarefas.index') }}#tarefas" class="py-1 hover:text-indigo-700 transition-colors whitespace-nowrap shrink-0 border-b-2 border-transparent hover:border-indigo-200">
                    Tarefas
                </a>
            </nav>

            <a
                href="{{ route('tarefas.create') }}"
                data-task-create
                data-store-url="{{ route('tarefas.store') }}"
                class="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 sm:px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-indigo-700 active:bg-indigo-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
                <span aria-hidden="true" class="text-base leading-none">+</span>
                <span>Nova Tarefa</span>
            </a>
        </div>
    </header>

    <main class="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 py-6 sm:py-8">
        @if (session('sucesso'))
            <div data-flash-message role="status" class="mb-6 flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
                <span>{{ session('sucesso') }}</span>
                <button type="button" data-dismiss-parent aria-label="Fechar notificação" class="rounded p-1 opacity-70 hover:opacity-100">✕</button>
            </div>
        @endif

        @if (session('erro'))
            <div role="alert" class="mb-6 flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-900">
                <span>{{ session('erro') }}</span>
                <button type="button" data-dismiss-parent aria-label="Fechar notificação" class="rounded p-1 opacity-70 hover:opacity-100">✕</button>
            </div>
        @endif

        @if ($errors->any())
            <div role="alert" class="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
                <p class="font-semibold mb-1">Verifique os campos assinalados:</p>
                <ul class="list-disc pl-5 space-y-0.5">
                    @foreach ($errors->all() as $erro)
                        <li>{{ $erro }}</li>
                    @endforeach
                </ul>
            </div>
        @endif

        @yield('conteudo')
    </main>

    {{-- Modal de confirmação antes de eliminar --}}
    <div
        id="confirm-delete-modal"
        class="hidden fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[1px]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-delete-title"
    >
        <div class="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <h2 id="confirm-delete-title" class="text-base font-bold text-slate-900">
                Eliminar Tarefa
            </h2>
            <p id="confirm-delete-message" class="mt-2 text-sm text-slate-600 leading-relaxed"></p>
            <div class="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
                <button
                    type="button"
                    data-delete-cancel
                    class="min-h-[42px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                >
                    Cancelar
                </button>
                <button
                    type="button"
                    data-delete-confirm
                    class="min-h-[42px] rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60 transition-colors"
                >
                    Eliminar Tarefa
                </button>
            </div>
        </div>
    </div>

    <footer class="border-t border-slate-200 bg-white">
        <div class="mx-auto flex max-w-6xl flex-col gap-1 sm:flex-row sm:items-center sm:justify-between px-4 sm:px-6 py-4 text-xs text-slate-500">
            <span class="font-medium text-slate-600">n-Lab</span>
            <span>Gestão de Tarefas</span>
        </div>
    </footer>
</body>
</html>
