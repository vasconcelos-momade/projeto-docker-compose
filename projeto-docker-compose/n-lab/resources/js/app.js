import axios from 'axios';

window.axios = axios;
window.axios.defaults.headers.common['X-Requested-With'] = 'XMLHttpRequest';

function formatarDataHoraPt(iso) {
    if (!iso) return '—';
    const data = new Date(iso);
    if (Number.isNaN(data.getTime())) return iso;
    return data.toLocaleString('pt-PT', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

function formatarDataPt(valor) {
    if (!valor) return '—';
    const parteData = valor.includes('T') ? valor.split('T')[0] : valor;
    const partes = parteData.split('-');
    if (partes.length !== 3) return valor;
    return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

function labelPrioridade(prioridade) {
    if (prioridade === 'alta') return 'Alta';
    if (prioridade === 'media') return 'Média';
    return 'Baixa';
}

document.addEventListener('DOMContentLoaded', () => {
    // Modal de confirmação de eliminação (sem usar window.confirm)
    const deleteModal = document.getElementById('confirm-delete-modal');
    const deleteMessage = document.getElementById('confirm-delete-message');
    const deleteConfirmBtn = document.querySelector('[data-delete-confirm]');
    let pendingDeleteForm = null;

    if (deleteModal && deleteMessage && deleteConfirmBtn) {
        const fecharConfirmacao = () => {
            pendingDeleteForm = null;
            deleteModal.classList.add('hidden');
        };

        document.querySelectorAll('[data-confirm-delete]').forEach((form) => {
            form.addEventListener('submit', (evento) => {
                if (form.dataset.confirmed === 'true') return;
                evento.preventDefault();
                pendingDeleteForm = form;
                const titulo = form.getAttribute('data-confirm-delete') || 'esta tarefa';
                deleteMessage.textContent = `Tem a certeza de que pretende eliminar "${titulo}"? Esta acção não pode ser desfeita.`;
                deleteModal.classList.remove('hidden');
            });
        });

        deleteConfirmBtn.addEventListener('click', () => {
            if (!pendingDeleteForm) return;
            pendingDeleteForm.dataset.confirmed = 'true';
            pendingDeleteForm.submit();
        });

        deleteModal.querySelectorAll('[data-delete-cancel]').forEach((btn) => {
            btn.addEventListener('click', fecharConfirmacao);
        });

        deleteModal.addEventListener('click', (evento) => {
            if (evento.target === deleteModal) fecharConfirmacao();
        });
    }

    // Fecho automático da notificação de sucesso
    const notificacao = document.querySelector('[data-flash-message]');
    if (notificacao) {
        setTimeout(() => {
            notificacao.classList.add('opacity-0', 'transition-opacity', 'duration-300');
            setTimeout(() => notificacao.remove(), 320);
        }, 4500);
    }

    // Modal de detalhes da tarefa com pedido real ao backend Laravel (GET /tarefas/{id})
    const detailModal = document.getElementById('task-detail-modal');
    if (detailModal) {
        const metaEl = document.getElementById('task-detail-meta');
        const titleEl = document.getElementById('task-detail-title');
        const descEl = document.getElementById('task-detail-description');
        const createdEl = document.getElementById('task-detail-created');
        const dueEl = document.getElementById('task-detail-due');
        const completedWrap = document.getElementById('task-detail-completed-wrap');
        const completedEl = document.getElementById('task-detail-completed');
        const editLink = document.getElementById('task-detail-edit-link');
        const loadingEl = document.getElementById('task-detail-loading');
        const contentEl = document.getElementById('task-detail-content');
        const errorEl = document.getElementById('task-detail-error');

        const fecharDetalhes = () => detailModal.classList.add('hidden');

        document.querySelectorAll('[data-task-view]').forEach((trigger) => {
            trigger.addEventListener('click', async (evento) => {
                const url = trigger.getAttribute('data-task-url');
                if (!url) return;

                evento.preventDefault();
                detailModal.classList.remove('hidden');

                if (titleEl) titleEl.textContent = 'Detalhes da tarefa';
                if (metaEl) metaEl.textContent = '';
                if (errorEl) {
                    errorEl.textContent = '';
                    errorEl.classList.add('hidden');
                }
                if (loadingEl) loadingEl.classList.remove('hidden');
                if (contentEl) contentEl.classList.add('hidden');
                if (editLink) editLink.classList.add('hidden');

                try {
                    const resposta = await fetch(url, {
                        headers: {
                            Accept: 'application/json',
                            'X-Requested-With': 'XMLHttpRequest',
                        },
                    });

                    if (!resposta.ok) {
                        throw new Error('Falha ao obter os detalhes da tarefa.');
                    }

                    const payload = await resposta.json();
                    const tarefa = payload.data;

                    if (metaEl) {
                        const estadoTexto = tarefa.concluida ? 'Concluída' : 'Pendente';
                        metaEl.textContent = `${estadoTexto} · Prioridade ${labelPrioridade(tarefa.prioridade)}`;
                    }
                    if (titleEl) titleEl.textContent = tarefa.titulo || '';
                    if (descEl) descEl.textContent = tarefa.descricao || 'Sem descrição adicional.';
                    if (createdEl) createdEl.textContent = formatarDataHoraPt(tarefa.created_at);
                    if (dueEl) dueEl.textContent = formatarDataPt(tarefa.data_limite);

                    if (completedWrap && completedEl) {
                        if (tarefa.concluida && tarefa.concluida_em) {
                            completedEl.textContent = formatarDataHoraPt(tarefa.concluida_em);
                            completedWrap.classList.remove('hidden');
                        } else {
                            completedWrap.classList.add('hidden');
                        }
                    }

                    if (editLink && tarefa.urls && tarefa.urls.edit) {
                        editLink.setAttribute('href', tarefa.urls.edit);
                        editLink.classList.remove('hidden');
                    }

                    if (loadingEl) loadingEl.classList.add('hidden');
                    if (contentEl) contentEl.classList.remove('hidden');
                } catch {
                    if (loadingEl) loadingEl.classList.add('hidden');
                    if (errorEl) {
                        errorEl.textContent = 'Não foi possível carregar os detalhes a partir do servidor.';
                        errorEl.classList.remove('hidden');
                    }
                }
            });
        });

        detailModal.querySelectorAll('[data-task-close]').forEach((btn) => {
            btn.addEventListener('click', fecharDetalhes);
        });

        detailModal.addEventListener('click', (evento) => {
            if (evento.target === detailModal) fecharDetalhes();
        });

        document.addEventListener('keydown', (evento) => {
            if (evento.key === 'Escape') {
                if (!detailModal.classList.contains('hidden')) fecharDetalhes();
                if (deleteModal && !deleteModal.classList.contains('hidden')) {
                    deleteModal.classList.add('hidden');
                    pendingDeleteForm = null;
                }
            }
        });
    }
});
