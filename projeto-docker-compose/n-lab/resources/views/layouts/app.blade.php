<!DOCTYPE html>
<html lang="pt">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>@yield('titulo', 'Gestor de Tarefas')</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@600;700&family=Public+Sans:wght@400;500;600&display=swap" rel="stylesheet">
    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body class="min-h-screen flex flex-col bg-slate-50 text-slate-900 antialiased">
    <header class="border-b border-slate-200 bg-white">
        <div class="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
            <a href="{{ route('tarefas.index') }}" class="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
                Gestor de Tarefas
            </a>

            <nav aria-label="Navegação principal" class="hidden sm:flex items-center gap-6 text-sm font-medium text-slate-600">
                <a href="{{ route('tarefas.index') }}" class="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
                    Painel
                </a>
                <a href="{{ route('tarefas.index') }}" class="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
                    Tarefas
                </a>
            </nav>

            <a href="{{ route('tarefas.create') }}" class="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0">
                Nova tarefa
            </a>
        </div>
    </header>

    <main class="mx-auto w-full max-w-6xl flex-1 px-6 py-8">
        @if (session('sucesso'))
            <div data-flash-message role="status" class="mb-6 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
                {{ session('sucesso') }}
            </div>
        @endif

        @if (session('erro'))
            <div role="alert" class="mb-6 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
                {{ session('erro') }}
            </div>
        @endif

        @if ($errors->any())
            <div role="alert" class="mb-6 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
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
        class="hidden fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-delete-title"
    >
        <div class="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-lg">
            <h2 id="confirm-delete-title" class="text-base font-semibold text-slate-900">
                Eliminar tarefa
            </h2>
            <p id="confirm-delete-message" class="mt-2 text-sm text-slate-600"></p>
            <div class="mt-5 flex items-center justify-end gap-3">
                <button
                    type="button"
                    data-delete-cancel
                    class="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                    Cancelar
                </button>
                <button
                    type="button"
                    data-delete-confirm
                    class="rounded-md bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800"
                >
                    Eliminar tarefa
                </button>
            </div>
        </div>
    </div>

    <footer class="border-t border-slate-200 bg-white">
        <div class="mx-auto max-w-6xl px-6 py-4 text-xs text-slate-500">
            Gestor de Tarefas
        </div>
    </footer>
</body>
</html>
