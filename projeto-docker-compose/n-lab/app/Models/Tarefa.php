<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Tarefa extends Model
{
    use HasFactory;

    protected $table = 'tarefas';

    protected $fillable = [
        'titulo',
        'descricao',
        'prioridade',
        'data_limite',
        'concluida',
        'concluida_em',
    ];

    protected function casts(): array
    {
        return [
            'concluida' => 'boolean',
            'data_limite' => 'date',
            'concluida_em' => 'datetime',
        ];
    }
}
