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

function getCsrfToken() {
    const meta = document.querySelector('meta[name="csrf-token"]');
    return meta ? meta.getAttribute('content') || '' : '';
}

document.addEventListener('DOMContentLoaded', () => {
    // Fechar notificações ao clicar no botão
    document.querySelectorAll('[data-dismiss-parent]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const parent = btn.parentElement;
            if (parent) parent.remove();
        });
    });

    // Fecho automático da notificação de sucesso
    const notificacao = document.querySelector('[data-flash-message]');
    if (notificacao) {
        setTimeout(() => {
            notificacao.classList.add('opacity-0', 'transition-opacity', 'duration-300');
            setTimeout(() => notificacao.remove(), 320);
        }, 4500);
    }

    // Submissão automática dos filtros ao alterar select (melhor UX)
    const filtroEstado = document.getElementById('estado');
    const filtroPrioridade = document.getElementById('prioridade');
    [filtroEstado, filtroPrioridade].forEach((select) => {
        if (select && select.form) {
            select.addEventListener('change', () => select.form.submit());
        }
    });

    // Modal de confirmação de eliminação (sem usar window.confirm)
    const deleteModal = document.getElementById('confirm-delete-modal');
    const deleteMessage = document.getElementById('confirm-delete-message');
    const deleteConfirmBtn = document.querySelector('[data-delete-confirm]');
    let pendingDeleteForm = null;

    if (deleteModal && deleteMessage && deleteConfirmBtn) {
        const fecharConfirmacao = () => {
            pendingDeleteForm = null;
            deleteConfirmBtn.disabled = false;
            deleteConfirmBtn.textContent = 'Eliminar Tarefa';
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
            if (!pendingDeleteForm || deleteConfirmBtn.disabled) return;
            deleteConfirmBtn.disabled = true;
            deleteConfirmBtn.textContent = 'A eliminar...';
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

    // Modal de criação e edição de tarefas (Nova Tarefa / Editar Tarefa)
    const formModal = document.getElementById('task-form-modal');
    const taskForm = document.getElementById('task-modal-form');
    if (formModal && taskForm) {
        const headingEl = document.getElementById('task-form-heading');
        const subtitleEl = document.getElementById('task-form-subtitle');
        const methodInput = document.getElementById('task-form-method');
        const titleInput = document.getElementById('modal-titulo');
        const descInput = document.getElementById('modal-descricao');
        const priorityInput = document.getElementById('modal-prioridade');
        const dueInput = document.getElementById('modal-data-limite');
        const completedWrap = document.getElementById('modal-concluida-wrap');
        const completedInput = document.getElementById('modal-concluida');
        const generalError = document.getElementById('task-form-error');
        const submitBtn = document.getElementById('task-form-submit');

        let isSubmitting = false;

        const clearFieldErrors = () => {
            if (generalError) {
                generalError.textContent = '';
                generalError.classList.add('hidden');
            }
            ['titulo', 'descricao', 'prioridade', 'data_limite'].forEach((field) => {
                const el = document.getElementById(`error-modal-${field}`);
                if (el) {
                    el.textContent = '';
                    el.classList.add('hidden');
                }
            });
            [titleInput, descInput, priorityInput, dueInput].forEach((input) => {
                if (input) {
                    input.classList.remove('border-red-400');
                    input.setAttribute('aria-invalid', 'false');
                }
            });
        };

        const showFieldError = (field, message) => {
            const el = document.getElementById(`error-modal-${field}`);
            if (el) {
                el.textContent = message;
                el.classList.remove('hidden');
            }
            const inputMap = {
                titulo: titleInput,
                descricao: descInput,
                prioridade: priorityInput,
                data_limite: dueInput,
            };
            const input = inputMap[field];
            if (input) {
                input.classList.add('border-red-400');
                input.setAttribute('aria-invalid', 'true');
            }
        };

        const fecharFormModal = () => {
            if (isSubmitting) return;
            formModal.classList.add('hidden');
        };

        // Abrir modal de criação
        document.querySelectorAll('[data-task-create]').forEach((trigger) => {
            trigger.addEventListener('click', (evento) => {
                const storeUrl = trigger.getAttribute('data-store-url');
                if (!storeUrl) return;
                evento.preventDefault();
                clearFieldErrors();
                if (headingEl) headingEl.textContent = 'Nova Tarefa';
                if (subtitleEl) subtitleEl.textContent = 'Preencha os dados para criar uma nova tarefa.';
                taskForm.setAttribute('action', storeUrl);
                if (methodInput) methodInput.value = 'POST';
                if (titleInput) titleInput.value = '';
                if (descInput) descInput.value = '';
                if (priorityInput) priorityInput.value = 'media';
                if (dueInput) dueInput.value = '';
                if (completedInput) completedInput.checked = false;
                if (completedWrap) {
                    completedWrap.classList.add('hidden');
                    completedWrap.classList.remove('flex');
                }
                formModal.classList.remove('hidden');
                if (titleInput) setTimeout(() => titleInput.focus(), 30);
            });
        });

        // Abrir modal de edição com dados reais do MySQL via GET /tarefas/{id}
        document.querySelectorAll('[data-task-edit]').forEach((trigger) => {
            trigger.addEventListener('click', async (evento) => {
                const showUrl = trigger.getAttribute('data-task-url');
                const updateUrl = trigger.getAttribute('data-update-url');
                if (!showUrl || !updateUrl) return;
                evento.preventDefault();
                clearFieldErrors();
                if (headingEl) headingEl.textContent = 'Editar Tarefa';
                if (subtitleEl) subtitleEl.textContent = 'A carregar dados actuais da tarefa...';
                taskForm.setAttribute('action', updateUrl);
                if (methodInput) methodInput.value = 'PUT';
                if (submitBtn) submitBtn.disabled = true;
                formModal.classList.remove('hidden');

                try {
                    const resposta = await fetch(showUrl, {
                        headers: {
                            Accept: 'application/json',
                            'X-Requested-With': 'XMLHttpRequest',
                        },
                    });
                    if (!resposta.ok) throw new Error('Falha ao obter dados.');
                    const payload = await resposta.json();
                    const tarefa = payload.data;

                    if (subtitleEl) subtitleEl.textContent = 'Actualize as informações da tarefa seleccionada.';
                    if (titleInput) titleInput.value = tarefa.titulo || '';
                    if (descInput) descInput.value = tarefa.descricao || '';
                    if (priorityInput) priorityInput.value = tarefa.prioridade || 'media';
                    if (dueInput) dueInput.value = tarefa.data_limite || '';
                    if (completedInput) completedInput.checked = Boolean(tarefa.concluida);
                    if (completedWrap) {
                        completedWrap.classList.remove('hidden');
                        completedWrap.classList.add('flex');
                    }
                    if (submitBtn) submitBtn.disabled = false;
                    if (titleInput) setTimeout(() => titleInput.focus(), 30);
                } catch {
                    if (generalError) {
                        generalError.textContent = 'Não foi possível carregar os dados da tarefa a partir do servidor.';
                        generalError.classList.remove('hidden');
                    }
                    if (submitBtn) submitBtn.disabled = false;
                }
            });
        });

        // Submissão AJAX com prevenção de duplicação e validação por campo
        taskForm.addEventListener('submit', async (evento) => {
            evento.preventDefault();
            if (isSubmitting) return;
            clearFieldErrors();

            const titulo = titleInput ? titleInput.value.trim() : '';
            if (!titulo) {
                showFieldError('titulo', 'Indique o título da tarefa.');
                if (generalError) {
                    generalError.textContent = 'Verifique os campos assinalados antes de guardar.';
                    generalError.classList.remove('hidden');
                }
                if (titleInput) titleInput.focus();
                return;
            }

            isSubmitting = true;
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.textContent = 'A guardar...';
            }

            const actionUrl = taskForm.getAttribute('action') || '/tarefas';
            const httpMethod = methodInput && methodInput.value === 'PUT' ? 'PUT' : 'POST';

            try {
                const resposta = await fetch(actionUrl, {
                    method: httpMethod,
                    headers: {
                        Accept: 'application/json',
                        'Content-Type': 'application/json',
                        'X-Requested-With': 'XMLHttpRequest',
                        'X-CSRF-TOKEN': getCsrfToken(),
                    },
                    body: JSON.stringify({
                        titulo,
                        descricao: descInput && descInput.value.trim() ? descInput.value.trim() : null,
                        prioridade: priorityInput ? priorityInput.value : 'media',
                        data_limite: dueInput && dueInput.value ? dueInput.value : null,
                        concluida: completedInput ? completedInput.checked : false,
                    }),
                });

                const payload = await resposta.json().catch(() => null);

                if (!resposta.ok) {
                    if (payload && payload.errors) {
                        Object.entries(payload.errors).forEach(([field, msgs]) => {
                            if (Array.isArray(msgs) && msgs[0]) {
                                showFieldError(field, String(msgs[0]));
                            }
                        });
                        if (generalError) {
                            generalError.textContent = 'Verifique os campos assinalados antes de guardar.';
                            generalError.classList.remove('hidden');
                        }
                    } else if (generalError) {
                        generalError.textContent =
                            (payload && payload.message) || 'Não foi possível guardar a tarefa no servidor.';
                        generalError.classList.remove('hidden');
                    }
                    isSubmitting = false;
                    if (submitBtn) {
                        submitBtn.disabled = false;
                        submitBtn.textContent = 'Guardar';
                    }
                    return;
                }

                window.location.reload();
            } catch {
                if (generalError) {
                    generalError.textContent = 'Erro de comunicação ao guardar a tarefa.';
                    generalError.classList.remove('hidden');
                }
                isSubmitting = false;
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Guardar';
                }
            }
        });

        formModal.querySelectorAll('[data-task-form-close]').forEach((btn) => {
            btn.addEventListener('click', fecharFormModal);
        });

        formModal.addEventListener('click', (evento) => {
            if (evento.target === formModal) fecharFormModal();
        });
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

                    if (!resposta.ok) throw new Error('Falha ao obter os detalhes da tarefa.');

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
    }

    document.addEventListener('keydown', (evento) => {
        if (evento.key !== 'Escape') return;
        if (detailModal && !detailModal.classList.contains('hidden')) {
            detailModal.classList.add('hidden');
        }
        if (deleteModal && !deleteModal.classList.contains('hidden')) {
            deleteModal.classList.add('hidden');
            pendingDeleteForm = null;
        }
        const submitBtn = document.getElementById('task-form-submit');
        if (formModal && !formModal.classList.contains('hidden') && (!submitBtn || !submitBtn.disabled)) {
            formModal.classList.add('hidden');
        }
    });
});
