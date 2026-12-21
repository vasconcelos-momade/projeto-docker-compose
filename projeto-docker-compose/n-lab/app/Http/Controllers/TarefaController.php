<?php

namespace App\Http\Controllers;

use App\Models\Tarefa;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\View\View;

class TarefaController extends Controller
{
    public function index(Request $request): View|JsonResponse
    {
        $pesquisa = trim((string) $request->query('q', ''));
        $estado = (string) $request->query('estado', 'todas');
        $prioridade = (string) $request->query('prioridade', 'todas');

        try {
            $query = Tarefa::query();

            if ($pesquisa !== '') {
                $query->where(function ($subQuery) use ($pesquisa) {
                    $subQuery->where('titulo', 'like', "%{$pesquisa}%")
                        ->orWhere('descricao', 'like', "%{$pesquisa}%");
                });
            }

            if ($estado === 'pendentes') {
                $query->where('concluida', false);
            } elseif ($estado === 'concluidas') {
                $query->where('concluida', true);
            }

            if (in_array($prioridade, ['baixa', 'media', 'alta'], true)) {
                $query->where('prioridade', $prioridade);
            }

            $tarefas = $query
                ->orderBy('concluida')
                ->orderByRaw("FIELD(prioridade, 'alta', 'media', 'baixa')")
                ->orderByRaw('data_limite IS NULL, data_limite ASC')
                ->latest('id')
                ->paginate(12)
                ->withQueryString();

            // Estatísticas calculadas directamente a partir da base de dados MySQL
            $estatisticas = Tarefa::query()
                ->selectRaw('COUNT(*) as total')
                ->selectRaw('SUM(CASE WHEN concluida = 0 THEN 1 ELSE 0 END) as pendentes')
                ->selectRaw('SUM(CASE WHEN concluida = 1 THEN 1 ELSE 0 END) as concluidas')
                ->first();

            $resumo = [
                'total' => (int) ($estatisticas->total ?? 0),
                'pendentes' => (int) ($estatisticas->pendentes ?? 0),
                'concluidas' => (int) ($estatisticas->concluidas ?? 0),
            ];
        } catch (\Throwable $e) {
            Log::error('Erro ao consultar tarefas no MySQL.', ['erro' => $e->getMessage()]);

            $erroBd = 'Não foi possível carregar as tarefas a partir da base de dados MySQL.';
            $resumo = [
                'total' => 0,
                'pendentes' => 0,
                'concluidas' => 0,
            ];

            if ($request->expectsJson()) {
                return response()->json([
                    'message' => $erroBd,
                    'data' => [],
                    'resumo' => $resumo,
                ], 500);
            }

            $tarefas = new LengthAwarePaginator([], 0, 12, 1, [
                'path' => $request->url(),
                'query' => $request->query(),
            ]);

            session()->flash('erro', $erroBd);

            return view('tarefas.index', compact(
                'tarefas',
                'resumo',
                'pesquisa',
                'estado',
                'prioridade'
            ));
        }

        if ($request->expectsJson()) {
            return response()->json([
                'data' => collect($tarefas->items())->map(fn (Tarefa $tarefa) => $this->formatTarefa($tarefa))->values(),
                'resumo' => $resumo,
                'meta' => [
                    'current_page' => $tarefas->currentPage(),
                    'last_page' => $tarefas->lastPage(),
                    'per_page' => $tarefas->perPage(),
                    'total' => $tarefas->total(),
                ],
            ]);
        }

        return view('tarefas.index', compact(
            'tarefas',
            'resumo',
            'pesquisa',
            'estado',
            'prioridade'
        ));
    }

    public function show(Request $request, Tarefa $tarefa): View|JsonResponse
    {
        if ($request->expectsJson()) {
            return response()->json([
                'data' => $this->formatTarefa($tarefa),
            ]);
        }

        return view('tarefas.show', compact('tarefa'));
    }

    public function create(): View
    {
        return view('tarefas.create');
    }

    public function store(Request $request): RedirectResponse|JsonResponse
    {
        $dados = $request->validate([
            'titulo' => ['required', 'string', 'max:140'],
            'descricao' => ['nullable', 'string', 'max:1000'],
            'prioridade' => ['required', 'in:baixa,media,alta'],
            'data_limite' => ['nullable', 'date'],
        ], [
            'titulo.required' => 'Indique o título da tarefa.',
            'titulo.string' => 'O título deve ser texto válido.',
            'titulo.max' => 'O título não pode exceder 140 caracteres.',
            'descricao.string' => 'A descrição deve ser texto válido.',
            'descricao.max' => 'A descrição não pode exceder 1000 caracteres.',
            'prioridade.required' => 'Seleccione a prioridade da tarefa.',
            'prioridade.in' => 'Escolha uma prioridade válida (baixa, média ou alta).',
            'data_limite.date' => 'Indique uma data limite válida.',
        ]);

        try {
            $tarefa = Tarefa::create([
                'titulo' => $dados['titulo'],
                'descricao' => $dados['descricao'] ?? null,
                'prioridade' => $dados['prioridade'],
                'data_limite' => $dados['data_limite'] ?? null,
                'concluida' => false,
            ]);

            $this->limparCacheResumo();
        } catch (\Throwable $e) {
            Log::error('Erro ao criar tarefa no MySQL.', ['erro' => $e->getMessage()]);
            $mensagem = 'Não foi possível guardar a tarefa na base de dados.';

            if ($request->expectsJson()) {
                return response()->json(['message' => $mensagem], 500);
            }

            return redirect()
                ->back()
                ->withInput()
                ->with('erro', $mensagem);
        }

        if ($request->expectsJson()) {
            return response()->json([
                'message' => 'Tarefa criada com sucesso.',
                'data' => $this->formatTarefa($tarefa),
            ], 201);
        }

        return redirect()
            ->route('tarefas.index')
            ->with('sucesso', 'Tarefa criada com sucesso.');
    }

    public function edit(Tarefa $tarefa): View
    {
        return view('tarefas.edit', compact('tarefa'));
    }

    public function update(Request $request, Tarefa $tarefa): RedirectResponse|JsonResponse
    {
        $dados = $request->validate([
            'titulo' => ['required', 'string', 'max:140'],
            'descricao' => ['nullable', 'string', 'max:1000'],
            'prioridade' => ['required', 'in:baixa,media,alta'],
            'data_limite' => ['nullable', 'date'],
            'concluida' => ['nullable', 'boolean'],
        ], [
            'titulo.required' => 'Indique o título da tarefa.',
            'titulo.string' => 'O título deve ser texto válido.',
            'titulo.max' => 'O título não pode exceder 140 caracteres.',
            'descricao.string' => 'A descrição deve ser texto válido.',
            'descricao.max' => 'A descrição não pode exceder 1000 caracteres.',
            'prioridade.required' => 'Seleccione a prioridade da tarefa.',
            'prioridade.in' => 'Escolha uma prioridade válida (baixa, média ou alta).',
            'data_limite.date' => 'Indique uma data limite válida.',
        ]);

        try {
            $concluida = $request->boolean('concluida');

            $tarefa->update([
                'titulo' => $dados['titulo'],
                'descricao' => $dados['descricao'] ?? null,
                'prioridade' => $dados['prioridade'],
                'data_limite' => $dados['data_limite'] ?? null,
                'concluida' => $concluida,
                'concluida_em' => $concluida ? ($tarefa->concluida_em ?? now()) : null,
            ]);

            $this->limparCacheResumo();
        } catch (\Throwable $e) {
            Log::error('Erro ao actualizar tarefa no MySQL.', ['erro' => $e->getMessage()]);
            $mensagem = 'Não foi possível actualizar a tarefa na base de dados.';

            if ($request->expectsJson()) {
                return response()->json(['message' => $mensagem], 500);
            }

            return redirect()
                ->back()
                ->withInput()
                ->with('erro', $mensagem);
        }

        if ($request->expectsJson()) {
            return response()->json([
                'message' => 'Tarefa actualizada com sucesso.',
                'data' => $this->formatTarefa($tarefa->fresh()),
            ]);
        }

        return redirect()
            ->route('tarefas.index')
            ->with('sucesso', 'Tarefa actualizada com sucesso.');
    }

    public function toggleConcluida(Request $request, Tarefa $tarefa): RedirectResponse|JsonResponse
    {
        try {
            $novoEstado = ! $tarefa->concluida;

            $tarefa->update([
                'concluida' => $novoEstado,
                'concluida_em' => $novoEstado ? now() : null,
            ]);

            $this->limparCacheResumo();
        } catch (\Throwable $e) {
            Log::error('Erro ao alterar estado da tarefa no MySQL.', ['erro' => $e->getMessage()]);
            $mensagem = 'Não foi possível actualizar o estado da tarefa.';

            if ($request->expectsJson()) {
                return response()->json(['message' => $mensagem], 500);
            }

            return redirect()
                ->back()
                ->with('erro', $mensagem);
        }

        $mensagem = $novoEstado
            ? 'Tarefa marcada como concluída.'
            : 'Tarefa marcada como pendente.';

        if ($request->expectsJson()) {
            return response()->json([
                'message' => $mensagem,
                'data' => $this->formatTarefa($tarefa->fresh()),
            ]);
        }

        return redirect()
            ->back()
            ->with('sucesso', $mensagem);
    }

    public function destroy(Request $request, Tarefa $tarefa): RedirectResponse|JsonResponse
    {
        try {
            $tarefa->delete();
            $this->limparCacheResumo();
        } catch (\Throwable $e) {
            Log::error('Erro ao eliminar tarefa no MySQL.', ['erro' => $e->getMessage()]);
            $mensagem = 'Não foi possível eliminar a tarefa da base de dados.';

            if ($request->expectsJson()) {
                return response()->json(['message' => $mensagem], 500);
            }

            return redirect()
                ->back()
                ->with('erro', $mensagem);
        }

        if ($request->expectsJson()) {
            return response()->json([
                'message' => 'Tarefa eliminada com sucesso.',
            ]);
        }

        return redirect()
            ->route('tarefas.index')
            ->with('sucesso', 'Tarefa eliminada com sucesso.');
    }

    private function formatTarefa(Tarefa $tarefa): array
    {
        return [
            'id' => $tarefa->id,
            'titulo' => $tarefa->titulo,
            'descricao' => $tarefa->descricao ?? '',
            'prioridade' => $tarefa->prioridade,
            'data_limite' => $tarefa->data_limite?->format('Y-m-d'),
            'concluida' => (bool) $tarefa->concluida,
            'concluida_em' => $tarefa->concluida_em?->toIso8601String(),
            'created_at' => $tarefa->created_at?->toIso8601String(),
            'updated_at' => $tarefa->updated_at?->toIso8601String(),
            'urls' => [
                'show' => route('tarefas.show', $tarefa),
                'edit' => route('tarefas.edit', $tarefa),
                'update' => route('tarefas.update', $tarefa),
                'toggle' => route('tarefas.concluir', $tarefa),
                'destroy' => route('tarefas.destroy', $tarefa),
            ],
        ];
    }

    private function limparCacheResumo(): void
    {
        try {
            Cache::forget('tarefas_resumo');
        } catch (\Throwable) {
            // Ignora indisponibilidade temporária do Redis sem bloquear operações MySQL
        }
    }
}
