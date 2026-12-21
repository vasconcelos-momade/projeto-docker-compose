import { useCallback, useEffect, useState } from 'react';
import { Check, Eye, Pencil, Plus, RefreshCw, Search, Trash2, X } from 'lucide-react';
import type { PrioridadeTarefa, ResumoTarefas, Tarefa } from '../types';

const PRIORIDADE_LABEL: Record<PrioridadeTarefa, string> = {
  alta: 'Alta',
  media: 'Média',
  baixa: 'Baixa',
};

const PRIORIDADE_CLASS: Record<PrioridadeTarefa, string> = {
  alta: 'text-red-700',
  media: 'text-amber-700',
  baixa: 'text-slate-600',
};

const EMPTY_SUMMARY: ResumoTarefas = {
  total: 0,
  pendentes: 0,
  concluidas: 0,
};

function formatDate(dateValue: string | null): string {
  if (!dateValue) return '—';
  const datePart = dateValue.includes('T') ? dateValue.split('T')[0] : dateValue;
  const parts = datePart.split('-');
  if (parts.length !== 3) return dateValue;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function formatDateTime(isoDate: string | null): string {
  if (!isoDate) return '—';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return formatDate(isoDate);
  return parsed.toLocaleString('pt-PT', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getCsrfToken(): string {
  const meta = document.querySelector('meta[name="csrf-token"]');
  return meta?.getAttribute('content') ?? '';
}

function buildJsonHeaders(hasBody = false): HeadersInit {
  const csrfToken = getCsrfToken();
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  };
  if (hasBody) {
    headers['Content-Type'] = 'application/json';
  }
  if (csrfToken) {
    headers['X-CSRF-TOKEN'] = csrfToken;
  }
  return headers;
}

async function parseJsonSafe(response: Response): Promise<Record<string, unknown> | null> {
  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    return null;
  }
  try {
    return (await response.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

interface FormState {
  titulo: string;
  descricao: string;
  prioridade: PrioridadeTarefa;
  dataLimite: string;
  concluida: boolean;
}

const EMPTY_FORM: FormState = {
  titulo: '',
  descricao: '',
  prioridade: 'media',
  dataLimite: '',
  concluida: false,
};

interface Notice {
  type: 'success' | 'error';
  message: string;
}

export function TaskManagerView() {
  const [tarefas, setTarefas] = useState<Tarefa[]>([]);
  const [resumo, setResumo] = useState<ResumoTarefas>(EMPTY_SUMMARY);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [pesquisa, setPesquisa] = useState('');
  const [termoAplicado, setTermoAplicado] = useState('');
  const [filtroEstado, setFiltroEstado] = useState<'todas' | 'pendentes' | 'concluidas'>('todas');
  const [filtroPrioridade, setFiltroPrioridade] = useState<'todas' | PrioridadeTarefa>('todas');

  const [modalAberto, setModalAberto] = useState(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [erroForm, setErroForm] = useState('');

  const [detalheTarefa, setDetalheTarefa] = useState<Tarefa | null>(null);
  const [carregandoDetalhe, setCarregandoDetalhe] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Tarefa | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  const carregarTarefas = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (termoAplicado) params.set('q', termoAplicado);
      if (filtroEstado !== 'todas') params.set('estado', filtroEstado);
      if (filtroPrioridade !== 'todas') params.set('prioridade', filtroPrioridade);

      const query = params.toString();
      const resposta = await fetch(`/tarefas${query ? `?${query}` : ''}`, {
        headers: buildJsonHeaders(),
      });

      const payload = await parseJsonSafe(resposta);

      if (!resposta.ok || !payload || !Array.isArray(payload.data)) {
        throw new Error(
          typeof payload?.message === 'string'
            ? payload.message
            : 'Não foi possível ligar ao servidor Laravel/MySQL.'
        );
      }

      setTarefas(payload.data as Tarefa[]);
      const resumoApi = payload.resumo as Partial<ResumoTarefas> | undefined;
      setResumo({
        total: typeof resumoApi?.total === 'number' ? resumoApi.total : 0,
        pendentes: typeof resumoApi?.pendentes === 'number' ? resumoApi.pendentes : 0,
        concluidas: typeof resumoApi?.concluidas === 'number' ? resumoApi.concluidas : 0,
      });
    } catch (err) {
      setTarefas([]);
      setResumo(EMPTY_SUMMARY);
      setNotice({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Não foi possível carregar as tarefas a partir do servidor Laravel/MySQL.',
      });
    } finally {
      setLoading(false);
    }
  }, [termoAplicado, filtroEstado, filtroPrioridade]);

  useEffect(() => {
    void carregarTarefas();
  }, [carregarTarefas]);

  useEffect(() => {
    if (!notice || notice.type === 'error') return;
    const timer = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  function submeterPesquisa(event: React.FormEvent) {
    event.preventDefault();
    setTermoAplicado(pesquisa.trim());
  }

  function abrirCriar() {
    setEditandoId(null);
    setForm(EMPTY_FORM);
    setErroForm('');
    setModalAberto(true);
  }

  function abrirEditar(tarefa: Tarefa) {
    setDetalheTarefa(null);
    setEditandoId(tarefa.id);
    setForm({
      titulo: tarefa.titulo,
      descricao: tarefa.descricao,
      prioridade: tarefa.prioridade,
      dataLimite: tarefa.data_limite ?? '',
      concluida: tarefa.concluida,
    });
    setErroForm('');
    setModalAberto(true);
  }

  async function abrirDetalhes(id: number) {
    setCarregandoDetalhe(true);
    setDetalheTarefa(null);
    try {
      const resposta = await fetch(`/tarefas/${id}`, {
        headers: buildJsonHeaders(),
      });
      const payload = await parseJsonSafe(resposta);

      if (!resposta.ok || !payload || !payload.data) {
        throw new Error(
          typeof payload?.message === 'string'
            ? payload.message
            : 'Não foi possível obter os detalhes da tarefa.'
        );
      }

      setDetalheTarefa(payload.data as Tarefa);
    } catch (err) {
      setNotice({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Não foi possível obter os detalhes da tarefa.',
      });
    } finally {
      setCarregandoDetalhe(false);
    }
  }

  async function guardarTarefa(event: React.FormEvent) {
    event.preventDefault();
    const titulo = form.titulo.trim();
    if (!titulo) {
      setErroForm('Indique o título da tarefa.');
      return;
    }

    setSubmitting(true);
    setErroForm('');

    try {
      const isEdit = editandoId !== null;
      const endpoint = isEdit ? `/tarefas/${editandoId}` : '/tarefas';
      const method = isEdit ? 'PUT' : 'POST';

      const resposta = await fetch(endpoint, {
        method,
        headers: buildJsonHeaders(true),
        body: JSON.stringify({
          titulo,
          descricao: form.descricao.trim() || null,
          prioridade: form.prioridade,
          data_limite: form.dataLimite || null,
          concluida: form.concluida,
        }),
      });

      const payload = await parseJsonSafe(resposta);

      if (!resposta.ok || !payload) {
        const errors = payload?.errors as Record<string, string[]> | undefined;
        const firstValidationError = errors
          ? Object.values(errors).flat()[0]
          : undefined;
        throw new Error(
          firstValidationError ||
            (typeof payload?.message === 'string'
              ? payload.message
              : 'Não foi possível guardar a tarefa no servidor.')
        );
      }

      setModalAberto(false);
      setNotice({
        type: 'success',
        message:
          typeof payload.message === 'string'
            ? payload.message
            : isEdit
              ? 'Tarefa actualizada com sucesso.'
              : 'Tarefa criada com sucesso.',
      });
      await carregarTarefas();
    } catch (err) {
      setErroForm(
        err instanceof Error
          ? err.message
          : 'Ocorreu um erro ao comunicar com o servidor Laravel/MySQL.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function alternarConclusao(tarefa: Tarefa) {
    try {
      const resposta = await fetch(`/tarefas/${tarefa.id}/concluir`, {
        method: 'PATCH',
        headers: buildJsonHeaders(),
      });
      const payload = await parseJsonSafe(resposta);

      if (!resposta.ok || !payload) {
        throw new Error(
          typeof payload?.message === 'string'
            ? payload.message
            : 'Não foi possível actualizar o estado da tarefa.'
        );
      }

      setNotice({
        type: 'success',
        message:
          typeof payload.message === 'string'
            ? payload.message
            : 'Estado da tarefa actualizado.',
      });
      if (detalheTarefa && detalheTarefa.id === tarefa.id && payload.data) {
        setDetalheTarefa(payload.data as Tarefa);
      }
      await carregarTarefas();
    } catch (err) {
      setNotice({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Não foi possível actualizar o estado da tarefa.',
      });
    }
  }

  async function eliminarTarefa(tarefa: Tarefa) {
    setSubmitting(true);
    try {
      const resposta = await fetch(`/tarefas/${tarefa.id}`, {
        method: 'DELETE',
        headers: buildJsonHeaders(),
      });
      const payload = await parseJsonSafe(resposta);

      if (!resposta.ok) {
        throw new Error(
          typeof payload?.message === 'string'
            ? payload.message
            : 'Não foi possível eliminar a tarefa.'
        );
      }

      setConfirmDelete(null);
      if (detalheTarefa && detalheTarefa.id === tarefa.id) {
        setDetalheTarefa(null);
      }
      setNotice({
        type: 'success',
        message:
          typeof payload?.message === 'string'
            ? payload.message
            : 'Tarefa eliminada com sucesso.',
      });
      await carregarTarefas();
    } catch (err) {
      setConfirmDelete(null);
      setNotice({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Não foi possível eliminar a tarefa.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div id="painel" className="space-y-6">
      {/* Cabeçalho do Painel */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Painel
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Organize, acompanhe e conclua as suas tarefas diárias num único espaço.
          </p>
        </div>

        <button
          type="button"
          onClick={abrirCriar}
          className="inline-flex items-center justify-center gap-2 rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Nova tarefa
        </button>
      </div>

      {/* Notificações de sucesso ou erro */}
      {notice && (
        <div
          role={notice.type === 'error' ? 'alert' : 'status'}
          className={`flex flex-wrap items-center justify-between gap-4 rounded-md border px-4 py-3 text-sm font-medium ${
            notice.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          <span>{notice.message}</span>
          <div className="flex items-center gap-3">
            {notice.type === 'error' && (
              <button
                type="button"
                onClick={() => void carregarTarefas()}
                className="inline-flex items-center gap-1.5 text-xs font-semibold underline underline-offset-2 hover:opacity-80"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Tentar novamente
              </button>
            )}
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Fechar notificação"
              className="opacity-70 hover:opacity-100"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Cartões de resumo reais vindos da base de dados MySQL */}
      <div className="grid grid-cols-1 sm:grid-cols-3 rounded-lg border border-slate-200 bg-white divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="px-5 py-4">
          <p className="text-xs font-medium text-slate-500">Total de tarefas</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">{resumo.total}</p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs font-medium text-slate-500">Pendentes</p>
          <p className="mt-1 text-2xl font-semibold text-amber-700 tabular-nums">{resumo.pendentes}</p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs font-medium text-slate-500">Concluídas</p>
          <p className="mt-1 text-2xl font-semibold text-emerald-700 tabular-nums">{resumo.concluidas}</p>
        </div>
      </div>

      {/* Pesquisa e filtros */}
      <div id="tarefas" className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <form onSubmit={submeterPesquisa} className="flex flex-1 max-w-md items-center gap-2">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={pesquisa}
              onChange={(e) => {
                const value = e.target.value;
                setPesquisa(value);
                if (value.trim() === '') setTermoAplicado('');
              }}
              placeholder="Pesquisar por título ou descrição..."
              aria-label="Pesquisar"
              className="w-full rounded-md border border-slate-300 bg-white pl-9 pr-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>
          <button
            type="submit"
            className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            Pesquisar
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center rounded-md bg-slate-100 p-1">
            {(['todas', 'pendentes', 'concluidas'] as const).map((opcao) => {
              const label =
                opcao === 'todas' ? 'Todas' : opcao === 'pendentes' ? 'Pendente' : 'Concluída';
              const ativo = filtroEstado === opcao;
              return (
                <button
                  key={opcao}
                  type="button"
                  onClick={() => setFiltroEstado(opcao)}
                  className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    ativo
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <select
            value={filtroPrioridade}
            onChange={(e) => setFiltroPrioridade(e.target.value as 'todas' | PrioridadeTarefa)}
            aria-label="Filtrar por prioridade"
            className="rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-slate-900 focus:outline-none"
          >
            <option value="todas">Todas as prioridades</option>
            <option value="alta">Alta</option>
            <option value="media">Média</option>
            <option value="baixa">Baixa</option>
          </select>
        </div>
      </div>

      {/* Lista / Tabela de tarefas */}
      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        {loading ? (
          <div className="px-6 py-14 text-center text-sm text-slate-500">
            A carregar tarefas...
          </div>
        ) : tarefas.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-semibold text-slate-900">Nenhuma tarefa encontrada.</p>
            <p className="mt-1 text-sm text-slate-500">Crie a sua primeira tarefa.</p>
            <button
              type="button"
              onClick={abrirCriar}
              className="mt-4 inline-flex items-center gap-2 rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Nova tarefa
            </button>
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="w-16 px-4 py-3">Estado</th>
                <th className="px-4 py-3">Tarefas</th>
                <th className="w-24 px-4 py-3">Prioridade</th>
                <th className="w-28 px-4 py-3">Criada em</th>
                <th className="w-28 px-4 py-3">Data limite</th>
                <th className="w-32 px-4 py-3 text-right">Acções</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {tarefas.map((tarefa) => (
                <tr key={tarefa.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3.5 align-top">
                    <button
                      type="button"
                      onClick={() => void alternarConclusao(tarefa)}
                      aria-label={
                        tarefa.concluida
                          ? `Marcar "${tarefa.titulo}" como pendente`
                          : `Marcar "${tarefa.titulo}" como concluída`
                      }
                      title={tarefa.concluida ? 'Marcar como pendente' : 'Marcar como concluída'}
                      className={`mt-0.5 flex h-5 w-5 items-center justify-center rounded border transition-colors ${
                        tarefa.concluida
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-slate-300 bg-white text-transparent hover:border-slate-500'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </td>
                  <td className="px-4 py-3.5 align-top">
                    <button
                      type="button"
                      onClick={() => void abrirDetalhes(tarefa.id)}
                      className={`text-left font-medium hover:underline underline-offset-2 ${
                        tarefa.concluida ? 'line-through text-slate-400' : 'text-slate-900'
                      }`}
                    >
                      {tarefa.titulo}
                    </button>
                    {tarefa.descricao && (
                      <p className="mt-0.5 text-xs text-slate-500 leading-relaxed line-clamp-2">
                        {tarefa.descricao}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3.5 align-top text-xs font-medium whitespace-nowrap">
                    <span className={PRIORIDADE_CLASS[tarefa.prioridade]}>
                      {PRIORIDADE_LABEL[tarefa.prioridade]}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 align-top text-xs text-slate-600 tabular-nums whitespace-nowrap">
                    {formatDate(tarefa.created_at)}
                  </td>
                  <td className="px-4 py-3.5 align-top text-xs text-slate-600 tabular-nums whitespace-nowrap">
                    {formatDate(tarefa.data_limite)}
                  </td>
                  <td className="px-4 py-3.5 align-top text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => void abrirDetalhes(tarefa.id)}
                        title="Ver detalhes"
                        aria-label={`Ver detalhes de ${tarefa.titulo}`}
                        className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                      >
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => abrirEditar(tarefa)}
                        title="Editar tarefa"
                        aria-label={`Editar ${tarefa.titulo}`}
                        className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(tarefa)}
                        title="Eliminar tarefa"
                        aria-label={`Eliminar ${tarefa.titulo}`}
                        className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-700 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Indicador de carregamento de detalhes */}
      {carregandoDetalhe && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-lg border border-slate-200 bg-white p-6 text-center text-sm text-slate-600 shadow-lg">
            A carregar detalhes da tarefa...
          </div>
        </div>
      )}

      {/* Modal de detalhes da tarefa */}
      {detalheTarefa && !carregandoDetalhe && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-detalhe-titulo"
        >
          <div className="w-full max-w-lg rounded-lg border border-slate-200 bg-white p-6 shadow-lg">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  {detalheTarefa.concluida ? 'Concluída' : 'Pendente'}
                  <span aria-hidden="true"> · </span>
                  <span className={PRIORIDADE_CLASS[detalheTarefa.prioridade]}>
                    Prioridade {PRIORIDADE_LABEL[detalheTarefa.prioridade]}
                  </span>
                </p>
                <h2
                  id="modal-detalhe-titulo"
                  className="mt-1 text-lg font-semibold text-slate-900"
                >
                  {detalheTarefa.titulo}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDetalheTarefa(null)}
                aria-label="Fechar"
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <p className="text-xs font-medium text-slate-500">Descrição</p>
                <p className="mt-1 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {detalheTarefa.descricao || 'Sem descrição adicional.'}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 border-t border-slate-200 pt-4 text-xs">
                <div>
                  <p className="font-medium text-slate-500">Criada em</p>
                  <p className="mt-1 text-slate-900 tabular-nums">
                    {formatDateTime(detalheTarefa.created_at)}
                  </p>
                </div>
                <div>
                  <p className="font-medium text-slate-500">Data limite</p>
                  <p className="mt-1 text-slate-900 tabular-nums">
                    {formatDate(detalheTarefa.data_limite)}
                  </p>
                </div>
                {detalheTarefa.concluida && detalheTarefa.concluida_em && (
                  <div className="col-span-2">
                    <p className="font-medium text-slate-500">Concluída em</p>
                    <p className="mt-1 text-emerald-700 tabular-nums">
                      {formatDateTime(detalheTarefa.concluida_em)}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => void alternarConclusao(detalheTarefa)}
                className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
              >
                {detalheTarefa.concluida ? 'Marcar como pendente' : 'Marcar como concluída'}
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => abrirEditar(detalheTarefa)}
                  className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
                >
                  Editar tarefa
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(detalheTarefa)}
                  className="rounded-md border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
                >
                  Eliminar tarefa
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Criar / Editar */}
      {modalAberto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-tarefa-titulo"
        >
          <div className="w-full max-w-lg rounded-lg border border-slate-200 bg-white p-6 shadow-lg">
            <div className="flex items-center justify-between mb-5">
              <h2 id="modal-tarefa-titulo" className="text-lg font-semibold text-slate-900">
                {editandoId !== null ? 'Editar tarefa' : 'Nova tarefa'}
              </h2>
              <button
                type="button"
                onClick={() => setModalAberto(false)}
                aria-label="Fechar"
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={(e) => void guardarTarefa(e)} className="space-y-4">
              {erroForm && (
                <p
                  role="alert"
                  className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-700"
                >
                  {erroForm}
                </p>
              )}

              <div>
                <label htmlFor="tarefa-titulo" className="block text-sm font-medium text-slate-800">
                  Título
                </label>
                <input
                  id="tarefa-titulo"
                  type="text"
                  maxLength={140}
                  value={form.titulo}
                  onChange={(e) => setForm((f) => ({ ...f, titulo: e.target.value }))}
                  placeholder="Indique o título da tarefa"
                  className="mt-1 w-full rounded-md border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                  autoFocus
                />
              </div>

              <div>
                <label htmlFor="tarefa-descricao" className="block text-sm font-medium text-slate-800">
                  Descrição (opcional)
                </label>
                <textarea
                  id="tarefa-descricao"
                  rows={3}
                  maxLength={1000}
                  value={form.descricao}
                  onChange={(e) => setForm((f) => ({ ...f, descricao: e.target.value }))}
                  placeholder="Adicione notas ou passos necessários..."
                  className="mt-1 w-full rounded-md border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="tarefa-prioridade" className="block text-sm font-medium text-slate-800">
                    Prioridade
                  </label>
                  <select
                    id="tarefa-prioridade"
                    value={form.prioridade}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, prioridade: e.target.value as PrioridadeTarefa }))
                    }
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                  >
                    <option value="baixa">Baixa</option>
                    <option value="media">Média</option>
                    <option value="alta">Alta</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="tarefa-prazo" className="block text-sm font-medium text-slate-800">
                    Data limite (opcional)
                  </label>
                  <input
                    id="tarefa-prazo"
                    type="date"
                    value={form.dataLimite}
                    onChange={(e) => setForm((f) => ({ ...f, dataLimite: e.target.value }))}
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                </div>
              </div>

              {editandoId !== null && (
                <label className="flex items-center gap-2 text-sm text-slate-800 select-none">
                  <input
                    type="checkbox"
                    checked={form.concluida}
                    onChange={(e) => setForm((f) => ({ ...f, concluida: e.target.checked }))}
                    className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                  />
                  Concluída
                </label>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalAberto(false)}
                  disabled={submitting}
                  className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  {submitting ? 'A guardar...' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Confirmar Eliminação */}
      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-lg">
            <h2 className="text-base font-semibold text-slate-900">Eliminar tarefa</h2>
            <p className="mt-2 text-sm text-slate-600">
              Tem a certeza de que pretende eliminar{' '}
              <span className="font-medium text-slate-900">"{confirmDelete.titulo}"</span>? Esta acção não pode ser desfeita.
            </p>
            <div className="mt-5 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                disabled={submitting}
                className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void eliminarTarefa(confirmDelete)}
                disabled={submitting}
                className="rounded-md bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800 disabled:opacity-60"
              >
                {submitting ? 'A eliminar...' : 'Eliminar tarefa'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
