<?php

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Redis;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\TarefaController;

Route::get('/', [TarefaController::class, 'index'])->name('tarefas.index');
Route::resource('tarefas', TarefaController::class);
Route::patch('/tarefas/{tarefa}/concluir', [TarefaController::class, 'toggleConcluida'])
    ->name('tarefas.concluir');

// Verificação prática de conectividade com MySQL e Redis na rede app-network
Route::get('/estado-servicos', function () {
    $estado = [
        'mysql' => 'indisponível',
        'redis' => 'indisponível',
        'cache_redis' => 'indisponível',
    ];

    try {
        DB::connection()->getPdo();
        $estado['mysql'] = 'ok';
    } catch (\Throwable $e) {
        $estado['mysql'] = 'erro: '.$e->getMessage();
    }

    try {
        $ping = Redis::ping();
        $estado['redis'] = ($ping === true || $ping === 'PONG' || strtoupper((string) $ping) === 'PONG')
            ? 'PONG'
            : (string) $ping;

        Cache::put('nlab_health_check', now()->toIso8601String(), 60);
        $estado['cache_redis'] = Cache::get('nlab_health_check') ? 'ok' : 'falhou';
    } catch (\Throwable $e) {
        $estado['redis'] = 'erro: '.$e->getMessage();
    }

    return response()->json($estado);
})->name('estado.servicos');
