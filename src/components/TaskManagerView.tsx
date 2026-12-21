import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Eye,
  Inbox,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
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

interface FieldErrors {
  titulo?: string;
  descricao?: string;
  prioridade?: string;
  data_limite?: string;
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

interface TaskManagerViewProps {
  createModalSignal: number;
}

export function TaskManagerView({ createModalSignal }: TaskManagerViewProps) {
  const [tarefas, setTarefas] = useState<Tarefa[]>([]);
  const [resumo, setResumo] = useState<ResumoTarefas>(EMPTY_SUMMARY);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const [pesquisa, setPesquisa] = useState('');
  const [termoAplicado, setTermoAplicado] = useState('');
  const [filtroEstado, setFiltroEstado] = useState<'todas' | 'pendentes' | 'concluidas'>('todas');
  const [filtroPrioridade, setFiltroPrioridade] = useState<'todas' | PrioridadeTarefa>('todas');

  const [modalAberto, setModalAberto] = useState(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [erroForm, setErroForm] = useState('');

  const [detalheTarefa, setDetalheTarefa] = useState<Tarefa | null>(null);
  const [carregandoDetalhe, setCarregandoDetalhe] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Tarefa | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  const titleInputRef = useRef<HTMLInputElement>(null);
  const hasActiveFilters =
    termoAplicado !== '' || filtroEstado !== 'todas' || filtroPrioridade !== 'todas';

  const carregarTarefas = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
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
      setLoadFailed(true);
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
    if (createModalSignal > 0) {
      setEditandoId(null);
      setForm(EMPTY_FORM);
      setFieldErrors({});
      setErroForm('');
      setModalAberto(true);
    }
  }, [createModalSignal]);

  useEffect(() => {
    if (modalAberto) {
      const timer = window.setTimeout(() => titleInputRef.current?.focus(), 30);
      return () => window.clearTimeout(timer);
    }
  }, [modalAberto]);

  useEffect(() => {
    if (!notice || notice.type === 'error') return;
    const timer = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      if (confirmDelete && !submitting) {
        setConfirmDelete(null);
      } else if (modalAberto && !submitting) {
        setModalAberto(false);
      } else if (detalheTarefa || carregandoDetalhe) {
        setDetalheTarefa(null);
        setCarregandoDetalhe(false);
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [confirmDelete, modalAberto, detalheTarefa, carregandoDetalhe, submitting]);

  function submeterPesquisa(event: React.FormEvent) {
    event.preventDefault();
    setTermoAplicado(pesquisa.trim());
  }

  function limparFiltros() {
    setPesquisa('');
    setTermoAplicado('');
    setFiltroEstado('todas');
    setFiltroPrioridade('todas');
  }

  function abrirCriar() {
    setEditandoId(null);
    setForm(EMPTY_FORM);
    setFieldErrors({});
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
    setFieldErrors({});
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
    if (submitting) return;

    const titulo = form.titulo.trim();
    const localErrors: FieldErrors = {};
    if (!titulo) {
      localErrors.titulo = 'Indique o título da tarefa.';
    } else if (titulo.length > 140) {
      localErrors.titulo = 'O título não pode exceder 140 caracteres.';
    }
    if (form.descricao.length > 1000) {
      localErrors.descricao = 'A descrição não pode exceder 1000 caracteres.';
    }

    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      setErroForm('Verifique os campos assinalados antes de guardar.');
      return;
    }

    setSubmitting(true);
    setFieldErrors({});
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
        const serverErrors = payload?.errors as Record<string, string[]> | undefined;
        if (serverErrors) {
          setFieldErrors({
            titulo: serverErrors.titulo?.[0],
            descricao: serverErrors.descricao?.[0],
            prioridade: serverErrors.prioridade?.[0],
            data_limite: serverErrors.data_limite?.[0],
          });
          setErroForm('Verifique os campos assinalados antes de guardar.');
        } else {
          setErroForm(
            typeof payload?.message === 'string'
              ? payload.message
              : 'Não foi possível guardar a tarefa no servidor.'
          );
        }
        return;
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
    if (togglingId === tarefa.id) return;
    setTogglingId(tarefa.id);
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
    } finally {
      setTogglingId(null);
    }
  }

  async function eliminarTarefa(tarefa: Tarefa) {
    if (submitting) return;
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

  const taxaConclusao =
    resumo.total > 0 ? Math.round((resumo.concluidas / resumo.total) * 100) : 0;

  return (
    <div id="painel" className="space-y-6">
      {/* Cabeçalho do Painel */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Painel de Tarefas
          </h1>
          <p className="mt-1 text-sm text-slate-600 max-w-2xl">
            Organize, acompanhe prioridades e conclua as suas tarefas diárias num único espaço.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void carregarTarefas()}
          disabled={loading}
          title="Actualizar dados"
          className="self-start sm:self-auto inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-indigo-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          Actualizar
        </button>
      </div>

      {/* Notificações de sucesso ou erro */}
      {notice && (
        <div
          role={notice.type === 'error' ? 'alert' : 'status'}
          className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm transition-opacity ${
            notice.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-900'
              : 'border-emerald-200 bg-emerald-50 text-emerald-900'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {notice.type === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            )}
            <span className="font-medium break-words">{notice.message}</span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {notice.type === 'error' && (
              <button
                type="button"
                onClick={() => void carregarTarefas()}
                className="text-xs font-semibold text-red-800 underline underline-offset-2 hover:text-red-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-600 rounded"
              >
                Tentar novamente
              </button>
            )}
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Fechar notificação"
              className="rounded p-1 opacity-70 hover:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-600"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Cartões compactos de estatísticas reais da base de dados */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-medium text-slate-500">Total de tarefas</p>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Inbox className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          {loading ? (
            <div className="mt-2 h-8 w-14 rounded bg-slate-100 animate-pulse" aria-hidden="true" />
          ) : (
            <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
              {resumo.total}
            </p>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-medium text-slate-500">Pendentes</p>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <Clock className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          {loading ? (
            <div className="mt-2 h-8 w-14 rounded bg-slate-100 animate-pulse" aria-hidden="true" />
          ) : (
            <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
              {resumo.pendentes}
            </p>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-medium text-slate-500">Concluídas</p>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          {loading ? (
            <div className="mt-2 h-8 w-14 rounded bg-slate-100 animate-pulse" aria-hidden="true" />
          ) : (
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <p className="text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
                {resumo.concluidas}
              </p>
              <span className="text-xs font-medium text-slate-500 tabular-nums">
                {taxaConclusao}%
              </span>
            </div>
          )}
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all duration-300"
              style={{ width: `${taxaConclusao}%` }}
            />
          </div>
        </div>
      </div>

      {/* Barra de pesquisa e filtros */}
      <div
        id="tarefas"
        className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3.5 lg:flex-row lg:items-center lg:justify-between"
      >
        <form onSubmit={submeterPesquisa} className="flex flex-1 gap-2">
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
              aria-label="Pesquisar tarefas"
              className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <button
            type="submit"
            className="min-h-[40px] rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            Pesquisar
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="group"
            aria-label="Filtrar por estado"
            className="inline-flex items-center rounded-lg bg-slate-100 p-1"
          >
            {(['todas', 'pendentes', 'concluidas'] as const).map((opcao) => {
              const label =
                opcao === 'todas' ? 'Todas' : opcao === 'pendentes' ? 'Pendente' : 'Concluída';
              const ativo = filtroEstado === opcao;
              return (
                <button
                  key={opcao}
                  type="button"
                  onClick={() => setFiltroEstado(opcao)}
                  className={`min-h-[34px] rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-600 ${
                    ativo
                      ? 'bg-white text-indigo-700 shadow-xs'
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
            className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="todas">Todas as prioridades</option>
            <option value="alta">Alta</option>
            <option value="media">Média</option>
            <option value="baixa">Baixa</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={limparFiltros}
              className="min-h-[36px] px-2 text-xs font-medium text-indigo-700 hover:text-indigo-900 underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Limpar filtros
            </button>
          )}
        </div>
      </div>

      {/* Área de Tarefas */}
      {loading ? (
        <div
          aria-busy="true"
          aria-label="A carregar tarefas"
          className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-200"
        >
          {[1, 2, 3, 4].map((row) => (
            <div key={row} className="flex items-center gap-4 px-5 py-4">
              <div className="h-5 w-5 rounded-md bg-slate-100 animate-pulse shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-2/5 rounded bg-slate-100 animate-pulse" />
                <div className="h-3 w-3/5 rounded bg-slate-100 animate-pulse" />
              </div>
              <div className="hidden sm:block h-4 w-16 rounded bg-slate-100 animate-pulse" />
              <div className="hidden sm:block h-4 w-20 rounded bg-slate-100 animate-pulse" />
            </div>
          ))}
        </div>
      ) : tarefas.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            {hasActiveFilters ? (
              <Search className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Inbox className="h-5 w-5" aria-hidden="true" />
            )}
          </div>
          <h2 className="mt-4 text-base font-semibold text-slate-900">
            {hasActiveFilters
              ? 'Sem resultados para a sua pesquisa'
              : 'Nenhuma tarefa encontrada.'}
          </h2>
          <p className="mt-1.5 text-sm text-slate-500 max-w-md mx-auto">
            {hasActiveFilters
              ? 'Nenhuma tarefa corresponde aos filtros aplicados. Experimente ajustar a pesquisa ou limpar os filtros.'
              : loadFailed
                ? 'Verifique a ligação ao servidor Laravel e à base de dados MySQL.'
                : 'Crie a sua primeira tarefa.'}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={limparFiltros}
                className="inline-flex min-h-[42px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 transition-colors"
              >
                Limpar filtros
              </button>
            ) : (
              <button
                type="button"
                onClick={abrirCriar}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 transition-colors"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Nova Tarefa
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Vista em cartões para telemóvel */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {tarefas.map((tarefa) => (
              <article
                key={tarefa.id}
                className={`rounded-xl border border-slate-200 bg-white p-4 transition-colors ${
                  tarefa.concluida ? 'opacity-80' : ''
                }`}
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => void alternarConclusao(tarefa)}
                    disabled={togglingId === tarefa.id}
                    title={tarefa.concluida ? 'Marcar como pendente' : 'Marcar como concluída'}
                    aria-label={
                      tarefa.concluida
                        ? `Marcar "${tarefa.titulo}" como pendente`
                        : `Marcar "${tarefa.titulo}" como concluída`
                    }
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
                      tarefa.concluida
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-slate-300 bg-white text-transparent hover:border-indigo-500'
                    }`}
                  >
                    {togglingId === tarefa.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" aria-hidden="true" />
                    ) : (
                      <Check className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => void abrirDetalhes(tarefa.id)}
                      className={`text-left text-base font-semibold leading-snug break-words hover:text-indigo-700 transition-colors ${
                        tarefa.concluida ? 'line-through text-slate-400' : 'text-slate-900'
                      }`}
                    >
                      {tarefa.titulo}
                    </button>

                    {tarefa.descricao && (
                      <p className="mt-1 text-sm text-slate-600 leading-relaxed line-clamp-2 break-words">
                        {tarefa.descricao}
                      </p>
                    )}

                    <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                      <span className={tarefa.concluida ? 'text-emerald-700 font-medium' : 'text-amber-700 font-medium'}>
                        {tarefa.concluida ? 'Concluída' : 'Pendente'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className={`font-medium ${PRIORIDADE_CLASS[tarefa.prioridade]}`}>
                        Prioridade {PRIORIDADE_LABEL[tarefa.prioridade]}
                      </span>
                      {tarefa.data_limite && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Calendar className="h-3 w-3 text-slate-400" aria-hidden="true" />
                            {formatDate(tarefa.data_limite)}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-end gap-1 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => void abrirDetalhes(tarefa.id)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-indigo-700 transition-colors"
                  >
                    <Eye className="h-4 w-4" aria-hidden="true" />
                    Ver
                  </button>
                  <button
                    type="button"
                    onClick={() => abrirEditar(tarefa)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-indigo-700 transition-colors"
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(tarefa)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-red-700 hover:bg-red-50 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    Eliminar
                  </button>
                </div>
              </article>
            ))}
          </div>

          {/* Vista em tabela para tablet e computador */}
          <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="w-14 px-4 py-3">Estado</th>
                  <th className="px-4 py-3">Tarefa</th>
                  <th className="w-28 px-4 py-3">Situação</th>
                  <th className="w-24 px-4 py-3">Prioridade</th>
                  <th className="w-28 px-4 py-3">Criada em</th>
                  <th className="w-28 px-4 py-3">Data limite</th>
                  <th className="w-36 px-4 py-3 text-right">Acções</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {tarefas.map((tarefa) => (
                  <tr
                    key={tarefa.id}
                    className={`group transition-colors hover:bg-indigo-50/30 ${
                      tarefa.concluida ? 'bg-slate-50/40' : ''
                    }`}
                  >
                    <td className="px-4 py-4 align-top">
                      <button
                        type="button"
                        onClick={() => void alternarConclusao(tarefa)}
                        disabled={togglingId === tarefa.id}
                        title={tarefa.concluida ? 'Marcar como pendente' : 'Marcar como concluída'}
                        aria-label={
                          tarefa.concluida
                            ? `Marcar "${tarefa.titulo}" como pendente`
                            : `Marcar "${tarefa.titulo}" como concluída`
                        }
                        className={`mt-0.5 flex h-5 w-5 items-center justify-center rounded-md border transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
                          tarefa.concluida
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-slate-300 bg-white text-transparent hover:border-indigo-500'
                        }`}
                      >
                        {togglingId === tarefa.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" aria-hidden="true" />
                        ) : (
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                    </td>
                    <td className="px-4 py-4 align-top max-w-md">
                      <button
                        type="button"
                        onClick={() => void abrirDetalhes(tarefa.id)}
                        className={`text-left font-semibold hover:text-indigo-700 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-600 rounded ${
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
                    <td className="px-4 py-4 align-top text-xs font-medium whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 ${
                          tarefa.concluida ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {tarefa.concluida ? (
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Circle className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {tarefa.concluida ? 'Concluída' : 'Pendente'}
                      </span>
                    </td>
                    <td className="px-4 py-4 align-top text-xs font-medium whitespace-nowrap">
                      <span className={PRIORIDADE_CLASS[tarefa.prioridade]}>
                        {PRIORIDADE_LABEL[tarefa.prioridade]}
                      </span>
                    </td>
                    <td className="px-4 py-4 align-top text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {formatDate(tarefa.created_at)}
                    </td>
                    <td className="px-4 py-4 align-top text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {formatDate(tarefa.data_limite)}
                    </td>
                    <td className="px-4 py-4 align-top text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => void abrirDetalhes(tarefa.id)}
                          title="Ver detalhes"
                          aria-label={`Ver detalhes de ${tarefa.titulo}`}
                          className="rounded-lg p-2 text-slate-500 hover:bg-indigo-50 hover:text-indigo-700 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-600"
                        >
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => abrirEditar(tarefa)}
                          title="Editar tarefa"
                          aria-label={`Editar ${tarefa.titulo}`}
                          className="rounded-lg p-2 text-slate-500 hover:bg-indigo-50 hover:text-indigo-700 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-600"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(tarefa)}
                          title="Eliminar tarefa"
                          aria-label={`Eliminar ${tarefa.titulo}`}
                          className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-700 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-600"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Indicador de carregamento de detalhes */}
      {carregandoDetalhe && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-6 py-5 text-sm font-medium text-slate-700 shadow-xl">
            <Loader2 className="h-4 w-4 animate-spin text-indigo-600" aria-hidden="true" />
            A carregar detalhes da tarefa...
          </div>
        </div>
      )}

      {/* Modal de detalhes da tarefa */}
      {detalheTarefa && !carregandoDetalhe && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-detalhe-titulo"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDetalheTarefa(null);
          }}
        >
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-500">
                  <span className={detalheTarefa.concluida ? 'text-emerald-700' : 'text-amber-700'}>
                    {detalheTarefa.concluida ? 'Concluída' : 'Pendente'}
                  </span>
                  <span aria-hidden="true"> · </span>
                  <span className={PRIORIDADE_CLASS[detalheTarefa.prioridade]}>
                    Prioridade {PRIORIDADE_LABEL[detalheTarefa.prioridade]}
                  </span>
                </p>
                <h2
                  id="modal-detalhe-titulo"
                  className="mt-1.5 text-xl font-bold text-slate-900 break-words"
                >
                  {detalheTarefa.titulo}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDetalheTarefa(null)}
                aria-label="Fechar detalhes"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-600"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 space-y-5">
              <div>
                <p className="text-xs font-medium text-slate-500">Descrição</p>
                <p className="mt-1.5 text-sm text-slate-700 leading-relaxed whitespace-pre-line break-words">
                  {detalheTarefa.descricao || 'Sem descrição adicional.'}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 border-t border-slate-200 pt-4 text-xs">
                <div>
                  <p className="font-medium text-slate-500">Criada em</p>
                  <p className="mt-1 text-sm text-slate-900 tabular-nums">
                    {formatDateTime(detalheTarefa.created_at)}
                  </p>
                </div>
                <div>
                  <p className="font-medium text-slate-500">Data limite</p>
                  <p className="mt-1 text-sm text-slate-900 tabular-nums">
                    {formatDate(detalheTarefa.data_limite)}
                  </p>
                </div>
                {detalheTarefa.concluida && detalheTarefa.concluida_em && (
                  <div className="sm:col-span-2">
                    <p className="font-medium text-slate-500">Concluída em</p>
                    <p className="mt-1 text-sm text-emerald-700 tabular-nums">
                      {formatDateTime(detalheTarefa.concluida_em)}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => void alternarConclusao(detalheTarefa)}
                disabled={togglingId === detalheTarefa.id}
                className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-60 transition-colors"
              >
                {detalheTarefa.concluida ? 'Marcar como pendente' : 'Marcar como concluída'}
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => abrirEditar(detalheTarefa)}
                  className="flex-1 sm:flex-none min-h-[42px] rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 transition-colors"
                >
                  Editar Tarefa
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(detalheTarefa)}
                  className="flex-1 sm:flex-none min-h-[42px] rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 transition-colors"
                >
                  Eliminar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Criar / Editar Tarefa */}
      {modalAberto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-tarefa-titulo"
          onClick={(e) => {
            if (e.target === e.currentTarget && !submitting) setModalAberto(false);
          }}
        >
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <h2 id="modal-tarefa-titulo" className="text-lg font-bold text-slate-900">
                  {editandoId !== null ? 'Editar Tarefa' : 'Nova Tarefa'}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {editandoId !== null
                    ? 'Actualize as informações da tarefa seleccionada.'
                    : 'Preencha os dados para criar uma nova tarefa.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => !submitting && setModalAberto(false)}
                disabled={submitting}
                aria-label="Fechar janela"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-600"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={(e) => void guardarTarefa(e)} noValidate className="mt-5 space-y-5">
              {erroForm && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" aria-hidden="true" />
                  <span>{erroForm}</span>
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label htmlFor="tarefa-titulo" className="block text-sm font-medium text-slate-800">
                    Título <span className="text-red-600">*</span>
                  </label>
                  <input
                    ref={titleInputRef}
                    id="tarefa-titulo"
                    type="text"
                    maxLength={140}
                    value={form.titulo}
                    onChange={(e) => {
                      setForm((f) => ({ ...f, titulo: e.target.value }));
                      if (fieldErrors.titulo) setFieldErrors((err) => ({ ...err, titulo: undefined }));
                    }}
                    aria-invalid={Boolean(fieldErrors.titulo)}
                    aria-describedby={fieldErrors.titulo ? 'erro-titulo' : undefined}
                    placeholder="Indique o título da tarefa"
                    className={`mt-1.5 w-full min-h-[42px] rounded-lg border px-3.5 py-2 text-sm text-slate-900 transition-colors focus:outline-none focus:ring-2 ${
                      fieldErrors.titulo
                        ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
                        : 'border-slate-300 focus:border-indigo-600 focus:ring-indigo-500/20'
                    }`}
                  />
                  {fieldErrors.titulo && (
                    <p id="erro-titulo" className="mt-1 text-xs font-medium text-red-700">
                      {fieldErrors.titulo}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="tarefa-descricao" className="block text-sm font-medium text-slate-800">
                    Descrição <span className="text-xs font-normal text-slate-400">(opcional)</span>
                  </label>
                  <textarea
                    id="tarefa-descricao"
                    rows={3}
                    maxLength={1000}
                    value={form.descricao}
                    onChange={(e) => {
                      setForm((f) => ({ ...f, descricao: e.target.value }));
                      if (fieldErrors.descricao)
                        setFieldErrors((err) => ({ ...err, descricao: undefined }));
                    }}
                    aria-invalid={Boolean(fieldErrors.descricao)}
                    aria-describedby={fieldErrors.descricao ? 'erro-descricao' : undefined}
                    placeholder="Adicione notas ou passos necessários..."
                    className={`mt-1.5 w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 transition-colors focus:outline-none focus:ring-2 ${
                      fieldErrors.descricao
                        ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
                        : 'border-slate-300 focus:border-indigo-600 focus:ring-indigo-500/20'
                    }`}
                  />
                  {fieldErrors.descricao && (
                    <p id="erro-descricao" className="mt-1 text-xs font-medium text-red-700">
                      {fieldErrors.descricao}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 border-t border-slate-100 pt-4">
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
                    className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  >
                    <option value="baixa">Baixa</option>
                    <option value="media">Média</option>
                    <option value="alta">Alta</option>
                  </select>
                  {fieldErrors.prioridade && (
                    <p className="mt-1 text-xs font-medium text-red-700">
                      {fieldErrors.prioridade}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="tarefa-prazo" className="block text-sm font-medium text-slate-800">
                    Data limite <span className="text-xs font-normal text-slate-400">(opcional)</span>
                  </label>
                  <input
                    id="tarefa-prazo"
                    type="date"
                    value={form.dataLimite}
                    onChange={(e) => {
                      setForm((f) => ({ ...f, dataLimite: e.target.value }));
                      if (fieldErrors.data_limite)
                        setFieldErrors((err) => ({ ...err, data_limite: undefined }));
                    }}
                    className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                  {fieldErrors.data_limite && (
                    <p className="mt-1 text-xs font-medium text-red-700">
                      {fieldErrors.data_limite}
                    </p>
                  )}
                </div>
              </div>

              {editandoId !== null && (
                <label className="flex min-h-[40px] items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-medium text-slate-800 select-none cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.concluida}
                    onChange={(e) => setForm((f) => ({ ...f, concluida: e.target.checked }))}
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
                  />
                  Marcar tarefa como concluída
                </label>
              )}

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setModalAberto(false)}
                  disabled={submitting}
                  className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60 transition-colors"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-eliminar-titulo"
          onClick={(e) => {
            if (e.target === e.currentTarget && !submitting) setConfirmDelete(null);
          }}
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <h2 id="modal-eliminar-titulo" className="text-base font-bold text-slate-900">
              Eliminar Tarefa
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Tem a certeza de que pretende eliminar{' '}
              <span className="font-semibold text-slate-900">"{confirmDelete.titulo}"</span>? Esta acção não pode ser desfeita.
            </p>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                disabled={submitting}
                className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void eliminarTarefa(confirmDelete)}
                disabled={submitting}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60 transition-colors"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {submitting ? 'A eliminar...' : 'Eliminar Tarefa'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
