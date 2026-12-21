export type PrioridadeTarefa = 'baixa' | 'media' | 'alta';

export interface Tarefa {
  id: number;
  titulo: string;
  descricao: string;
  prioridade: PrioridadeTarefa;
  data_limite: string | null;
  concluida: boolean;
  concluida_em: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface ResumoTarefas {
  total: number;
  pendentes: number;
  concluidas: number;
}
