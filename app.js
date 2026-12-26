document.addEventListener('DOMContentLoaded', () => {
    const STORAGE_KEY = 'horarios_utesianos_v2';

    const DEFAULT_STYLE = {
        modoEstilo: 'gradiente',
        colorPresencialOverride: '#7C9A6B',
        colorVirtualOverride: '#4D5D43',
        gradDirection: '135deg',
        darkMode: false,
        texts: {
            title: 'HORARIO',
            subtitle: 'UTESA · Ciclo Académico',
            footer: 'Notas de cursada · Guardado local automático'
        }
    };

    const state = {
        materias: [],
        editingId: null,
        modoEstilo: DEFAULT_STYLE.modoEstilo,
        colorPresencialOverride: DEFAULT_STYLE.colorPresencialOverride,
        colorVirtualOverride: DEFAULT_STYLE.colorVirtualOverride,
        gradDirection: DEFAULT_STYLE.gradDirection,
        darkMode: DEFAULT_STYLE.darkMode,
        texts: { ...DEFAULT_STYLE.texts }
    };

    const form = document.getElementById('schedule-form');
    const tbody = document.querySelector('.schedule-table tbody');
    const headerElement = document.getElementById('schedule-header');
    const saveStatus = document.getElementById('save-status');

    const inputNombre = document.getElementById('materia-nombre');
    const selectDia = document.getElementById('materia-dia');
    const horaInicioInput = document.getElementById('hora-inicio');
    const horaFinInput = document.getElementById('hora-fin');
    const tandaSelect = document.getElementById('tanda');
    const horarioInputsContainer = document.getElementById('horario-inputs-container');
    const inputAula = document.getElementById('materia-aula');
    const selectModalidad = document.getElementById('materia-modalidad');

    const btnSubmit = document.getElementById('btn-submit');
    const btnCancelEdit = document.getElementById('btn-cancel-edit');
    const btnClearAll = document.getElementById('btn-clear-all');
    const btnResetStyle = document.getElementById('btn-reset-style');

    const colorSolid = document.getElementById('color-solid');
    const gradColor1 = document.getElementById('grad-color1');
    const gradColor2 = document.getElementById('grad-color2');
    const gradDirection = document.getElementById('grad-direction');

    const btnExportImg = document.getElementById('btn-export-img');
    const btnDarkMode = document.getElementById('btn-dark-mode');
    const scheduleCard = document.getElementById('schedule-card');

    const titleEl = document.getElementById('schedule-title');
    const subtitleEl = document.getElementById('schedule-subtitle');
    const footerEl = document.getElementById('schedule-footer-text');

    const diasOrden = [
        'LUNES', 'MARTES', 'MIÉRCOLES', 'JUEVES',
        'VIERNES', 'SÁBADO', 'VIRTUAL / SIN HORARIO FIJO'
    ];

    function setStatus(label) {
        if (!saveStatus) return;
        saveStatus.textContent = label;
    }

    function saveToStorage() {
        try {
            const payload = {
                materias: state.materias,
                modoEstilo: state.modoEstilo,
                colorPresencialOverride: state.colorPresencialOverride,
                colorVirtualOverride: state.colorVirtualOverride,
                gradDirection: state.gradDirection,
                darkMode: state.darkMode,
                texts: {
                    title: titleEl?.textContent.trim() || state.texts.title,
                    subtitle: subtitleEl?.textContent.trim() || state.texts.subtitle,
                    footer: footerEl?.textContent.trim() || state.texts.footer
                }
            };
            localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
            setStatus('Guardado');
        } catch (err) {
            console.error('Error guardando en localStorage:', err);
            setStatus('Sin espacio');
        }
    }

    function applyStyleState() {
        if (gradColor1) gradColor1.value = state.colorPresencialOverride;
        if (gradColor2) gradColor2.value = state.colorVirtualOverride;
        if (gradDirection) gradDirection.value = state.gradDirection;
        if (colorSolid) colorSolid.value = state.colorPresencialOverride;

        applyThemeMode();
        applyHeaderStyle();
    }

    function loadFromStorage() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) {
                applyStyleState();
                return;
            }
            const data = JSON.parse(raw);

            state.materias = Array.isArray(data.materias) ? data.materias : [];
            state.modoEstilo = data.modoEstilo || DEFAULT_STYLE.modoEstilo;
            state.colorPresencialOverride = data.colorPresencialOverride || DEFAULT_STYLE.colorPresencialOverride;
            state.colorVirtualOverride = data.colorVirtualOverride || DEFAULT_STYLE.colorVirtualOverride;
            state.gradDirection = data.gradDirection || DEFAULT_STYLE.gradDirection;
            state.darkMode = Boolean(data.darkMode);

            if (data.texts) {
                if (titleEl && data.texts.title) titleEl.textContent = data.texts.title;
                if (subtitleEl && data.texts.subtitle) subtitleEl.textContent = data.texts.subtitle;
                if (footerEl && data.texts.footer) footerEl.textContent = data.texts.footer;
            }

            applyStyleState();
        } catch (err) {
            console.error('Error leyendo localStorage:', err);
            applyStyleState();
        }
    }

    function getContrastColor(hexColor) {
        const clean = (hexColor || '#4D5D43').replace('#', '');
        const r = parseInt(clean.slice(0, 2), 16) || 0;
        const g = parseInt(clean.slice(2, 4), 16) || 0;
        const b = parseInt(clean.slice(4, 6), 16) || 0;
        const yiq = (r * 299 + g * 587 + b * 114) / 1000;
        return yiq >= 145 ? '#263021' : '#FDFBF7';
    }

    function applyThemeMode() {
        document.body.classList.toggle('dark-mode', state.darkMode);
        if (btnDarkMode) {
            btnDarkMode.textContent = state.darkMode ? '☀️ Claro' : '🌙 Oscuro';
        }
    }

    function applyHeaderStyle() {
        if (!headerElement) return;
        if (state.modoEstilo === 'solido') {
            headerElement.style.background = state.colorPresencialOverride;
            headerElement.style.color = getContrastColor(state.colorPresencialOverride);
        } else {
            headerElement.style.background = `linear-gradient(${state.gradDirection}, ${state.colorPresencialOverride}, ${state.colorVirtualOverride})`;
            headerElement.style.color = getContrastColor(state.colorPresencialOverride);
        }
    }

    function toggleTimeInputs(esVirtualFijo) {
        if (!horarioInputsContainer) return;
        horarioInputsContainer.classList.toggle('hidden', esVirtualFijo);
        horaInicioInput.required = !esVirtualFijo;
        horaFinInput.required = !esVirtualFijo;
        if (esVirtualFijo && !inputAula.value.trim()) {
            inputAula.value = 'VIRTU';
        } else if (!esVirtualFijo && inputAula.value === 'VIRTU') {
            inputAula.value = '';
        }
    }

    selectDia?.addEventListener('change', () => {
        toggleTimeInputs(selectDia.value === 'VIRTUAL / SIN HORARIO FIJO');
    });

    function parseTimeToMinutes(timeStr, tanda) {
        const [hRaw = '0', mRaw = '0'] = timeStr.split(':');
        let hours = parseInt(hRaw, 10) || 0;
        const minutes = parseInt(mRaw, 10) || 0;
        if (tanda === 'pm' && hours < 12) hours += 12;
        if (tanda === 'am' && hours === 12) hours = 0;
        return hours * 60 + minutes;
    }

    function exitEditMode() {
        state.editingId = null;
        form.reset();
        toggleTimeInputs(false);
        btnSubmit.textContent = 'Agregar Asignatura';
        btnCancelEdit.classList.add('hidden');
    }

    function startEdit(id) {
        const materia = state.materias.find(m => m.id === id);
        if (!materia) return;

        state.editingId = id;
        inputNombre.value = materia.nombre;
        selectDia.value = materia.dia;
        toggleTimeInputs(materia.dia === 'VIRTUAL / SIN HORARIO FIJO');

        horaInicioInput.value = materia.horaInicioRaw || '';
        horaFinInput.value = materia.horaFinRaw || '';
        tandaSelect.value = materia.tanda || 'am';
        inputAula.value = materia.aula;
        selectModalidad.value = materia.modalidad;

        btnSubmit.textContent = 'Guardar Cambios';
        btnCancelEdit.classList.remove('hidden');
        inputNombre.focus();
    }

    btnCancelEdit?.addEventListener('click', exitEditMode);

    form?.addEventListener('submit', (e) => {
        e.preventDefault();

        const diaSeleccionado = selectDia.value;
        const esVirtualFijo = diaSeleccionado === 'VIRTUAL / SIN HORARIO FIJO';

        let horaFormateada = 'Sin horario fijo';
        let minutosInicio = 9999;
        let horaInicioRaw = '';
        let horaFinRaw = '';
        let tanda = tandaSelect.value;

        if (!esVirtualFijo) {
            horaInicioRaw = horaInicioInput.value.trim();
            horaFinRaw = horaFinInput.value.trim();
            horaFormateada = `${horaInicioRaw} a ${horaFinRaw} ${tanda}`;
            minutosInicio = parseTimeToMinutes(horaInicioRaw, tanda);
        }

        const datosMateria = {
            nombre: inputNombre.value.trim(),
            dia: diaSeleccionado,
            hora: horaFormateada,
            horaInicioRaw,
            horaFinRaw,
            tanda,
            minutosInicio,
            aula: inputAula.value.trim(),
            modalidad: esVirtualFijo ? 'Virtual' : selectModalidad.value
        };

        if (state.editingId) {
            state.materias = state.materias.map(m =>
                m.id === state.editingId ? { ...m, ...datosMateria } : m
            );
        } else {
            state.materias.push({
                id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()),
                ...datosMateria
            });
        }

        saveToStorage();
        renderSchedule();
        exitEditMode();
    });

    function deleteMateria(id) {
        state.materias = state.materias.filter(m => m.id !== id);
        if (state.editingId === id) exitEditMode();
        saveToStorage();
        renderSchedule();
    }

    btnClearAll?.addEventListener('click', () => {
        if (!state.materias.length) return;
        if (confirm('¿Borrar todas las asignaturas del horario?')) {
            state.materias = [];
            exitEditMode();
            saveToStorage();
            renderSchedule();
        }
    });

    btnResetStyle?.addEventListener('click', () => {
        state.modoEstilo = DEFAULT_STYLE.modoEstilo;
        state.colorPresencialOverride = DEFAULT_STYLE.colorPresencialOverride;
        state.colorVirtualOverride = DEFAULT_STYLE.colorVirtualOverride;
        state.gradDirection = DEFAULT_STYLE.gradDirection;
        state.darkMode = DEFAULT_STYLE.darkMode;

        if (titleEl) titleEl.textContent = DEFAULT_STYLE.texts.title;
        if (subtitleEl) subtitleEl.textContent = DEFAULT_STYLE.texts.subtitle;
        if (footerEl) footerEl.textContent = DEFAULT_STYLE.texts.footer;

        applyStyleState();
        saveToStorage();
    });

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function renderSchedule() {
        if (!tbody) return;
        tbody.innerHTML = '';

        if (!state.materias.length) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="5" class="empty-state">
                        Aún no hay asignaturas. Agrega una desde el panel para empezar.
                    </td>
                </tr>`;
            return;
        }

        diasOrden.forEach(dia => {
            const materiasDelDia = state.materias
                .filter(m => m.dia === dia)
                .sort((a, b) => a.minutosInicio - b.minutosInicio);

            if (!materiasDelDia.length) return;

            const dayRow = document.createElement('tr');
            dayRow.className = 'day-header-row';
            dayRow.innerHTML = `<td colspan="5">${escapeHtml(dia)}</td>`;
            tbody.appendChild(dayRow);

            materiasDelDia.forEach(m => {
                const row = document.createElement('tr');
                const esPresencial = m.modalidad.toLowerCase() === 'presencial';
                const badgeClass = esPresencial ? 'badge-presencial' : 'badge-virtual';

                row.innerHTML = `
                    <td><strong>${escapeHtml(m.nombre)}</strong></td>
                    <td>${escapeHtml(m.hora)}</td>
                    <td>${escapeHtml(m.aula)}</td>
                    <td><span class="${badgeClass}">${escapeHtml(m.modalidad)}</span></td>
                    <td class="action-cell">
                        <div class="action-btns">
                            <button type="button" class="icon-btn edit" data-id="${m.id}">Editar</button>
                            <button type="button" class="icon-btn delete" data-id="${m.id}">✕</button>
                        </div>
                    </td>
                `;

                row.querySelector('.edit')?.addEventListener('click', () => startEdit(m.id));
                row.querySelector('.delete')?.addEventListener('click', () => deleteMateria(m.id));
                tbody.appendChild(row);
            });
        });
    }

    [titleEl, subtitleEl, footerEl].forEach(el => {
        el?.addEventListener('input', () => {
            setStatus('Editando...');
            saveToStorage();
        });
    });

    colorSolid?.addEventListener('input', (e) => {
        state.modoEstilo = 'solido';
        state.colorPresencialOverride = e.target.value;
        applyHeaderStyle();
        saveToStorage();
    });

    function updateGradient() {
        state.modoEstilo = 'gradiente';
        state.colorPresencialOverride = gradColor1?.value || DEFAULT_STYLE.colorPresencialOverride;
        state.colorVirtualOverride = gradColor2?.value || DEFAULT_STYLE.colorVirtualOverride;
        state.gradDirection = gradDirection?.value || DEFAULT_STYLE.gradDirection;
        applyHeaderStyle();
        saveToStorage();
    }

    gradColor1?.addEventListener('input', updateGradient);
    gradColor2?.addEventListener('input', updateGradient);
    gradDirection?.addEventListener('change', updateGradient);

    btnDarkMode?.addEventListener('click', () => {
        state.darkMode = !state.darkMode;
        applyThemeMode();
        saveToStorage();
    });

    btnExportImg?.addEventListener('click', () => {
        if (!window.html2canvas || !scheduleCard) return;
        scheduleCard.classList.add('exporting');
        const bg = getComputedStyle(document.body).getPropertyValue('--bg-paper').trim() || '#FDFBF7';

        html2canvas(scheduleCard, { scale: 2, useCORS: true, backgroundColor: bg })
            .then(canvas => {
                const link = document.createElement('a');
                link.download = 'horario-utesianos.png';
                link.href = canvas.toDataURL('image/png');
                link.click();
            })
            .finally(() => scheduleCard.classList.remove('exporting'));
    });

    loadFromStorage();
    renderSchedule();
});
