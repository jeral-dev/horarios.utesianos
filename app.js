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
        applyPalette();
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

    const INK_DARK = '#111711';
    const INK_LIGHT = '#FDFBF7';

    function normalizeHex(value, fallback = DEFAULT_STYLE.colorPresencialOverride) {
        let hex = String(value || '').trim().replace('#', '');
        if (hex.length === 3) {
            hex = hex.split('').map(ch => ch + ch).join('');
        }
        if (!/^[0-9a-fA-F]{6}$/.test(hex)) return fallback;
        return `#${hex.toUpperCase()}`;
    }

    function hexToRgb(hex) {
        const clean = normalizeHex(hex).slice(1);
        return {
            r: parseInt(clean.slice(0, 2), 16),
            g: parseInt(clean.slice(2, 4), 16),
            b: parseInt(clean.slice(4, 6), 16)
        };
    }

    function rgbToHex({ r, g, b }) {
        const toHex = value => Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, '0');
        return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
    }

    // weightA = proporción del primer color (0..1)
    function mixColors(colorA, colorB, weightA) {
        const a = hexToRgb(colorA);
        const b = hexToRgb(colorB);
        const w = Math.max(0, Math.min(1, weightA));
        return rgbToHex({
            r: a.r * w + b.r * (1 - w),
            g: a.g * w + b.g * (1 - w),
            b: a.b * w + b.b * (1 - w)
        });
    }

    function getLuminance(hex) {
        const { r, g, b } = hexToRgb(hex);
        const channel = value => {
            const s = value / 255;
            return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
        };
        return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
    }

    function getContrastRatio(colorA, colorB) {
        const l1 = getLuminance(colorA);
        const l2 = getLuminance(colorB);
        const lighter = Math.max(l1, l2);
        const darker = Math.min(l1, l2);
        return (lighter + 0.05) / (darker + 0.05);
    }

    function pickTextColor(background, darkText = INK_DARK, lightText = INK_LIGHT) {
        return getContrastRatio(darkText, background) >= getContrastRatio(lightText, background)
            ? darkText
            : lightText;
    }

    function pickGradientText(colorA, colorB) {
        const darkScore = Math.min(getContrastRatio(INK_DARK, colorA), getContrastRatio(INK_DARK, colorB));
        const lightScore = Math.min(getContrastRatio(INK_LIGHT, colorA), getContrastRatio(INK_LIGHT, colorB));
        return darkScore >= lightScore ? INK_DARK : INK_LIGHT;
    }

    // Ajusta un color hacia claro/oscuro hasta alcanzar el contraste mínimo
    // frente a todas las superficies indicadas.
    function ensureContrast(color, backgrounds, targetRatio, direction) {
        const normalized = normalizeHex(color);
        const surfaces = backgrounds.map(bg => normalizeHex(bg));
        const minContrast = candidate => Math.min(...surfaces.map(bg => getContrastRatio(candidate, bg)));

        if (minContrast(normalized) >= targetRatio) return normalized;

        let endpoint = direction;
        if (!endpoint) {
            const avgLum = surfaces.reduce((sum, bg) => sum + getLuminance(bg), 0) / surfaces.length;
            endpoint = avgLum > 0.4 ? 'dark' : 'light';
        }
        const target = endpoint === 'light' ? '#FFFFFF' : '#000000';

        for (let step = 1; step <= 20; step++) {
            const candidate = mixColors(target, normalized, step / 20);
            if (minContrast(candidate) >= targetRatio) return candidate;
        }
        return target;
    }

    function applyThemeMode() {
        document.body.classList.toggle('dark-mode', state.darkMode);
        if (btnDarkMode) {
            btnDarkMode.textContent = state.darkMode ? '☀️ Claro' : '🌙 Oscuro';
        }
    }

    function applyPalette() {
        const body = document.body;
        const base = normalizeHex(state.colorPresencialOverride, DEFAULT_STYLE.colorPresencialOverride);
        const accent = state.modoEstilo === 'solido'
            ? base
            : normalizeHex(state.colorVirtualOverride, DEFAULT_STYLE.colorVirtualOverride);
        const isDark = Boolean(state.darkMode);

        // Superficies y bordes
        const bgPaper = isDark ? mixColors('#0D100D', base, 0.90) : mixColors('#FFFFFF', base, 0.94);
        const bgPanel = isDark ? mixColors('#121712', base, 0.84) : mixColors('#FFFFFF', base, 0.88);
        const bgCard = isDark ? mixColors('#0F140F', base, 0.88) : mixColors('#FFFFFF', base, 0.965);
        const surfaceCream = isDark ? mixColors('#1A211A', base, 0.74) : mixColors('#FFFFFF', base, 0.80);
        const sageSoft = isDark ? mixColors('#1B231B', base, 0.58) : mixColors('#FFFFFF', base, 0.64);
        const rowHover = isDark ? mixColors(bgCard, base, 0.74) : mixColors('#FFFFFF', base, 0.91);
        const inputBg = isDark ? mixColors('#0A0E0A', base, 0.85) : mixColors('#FFFFFF', base, 0.97);
        const borderRaw = isDark ? mixColors(bgCard, base, 0.60) : mixColors('#FFFFFF', base, 0.70);
        const borderColor = ensureContrast(
            borderRaw,
            [bgCard, bgPanel],
            isDark ? 1.4 : 1.25,
            isDark ? 'light' : 'dark'
        );

        // Textos
        const textMainRaw = isDark ? mixColors('#EEF3EE', base, 0.92) : mixColors('#20261F', base, 0.90);
        const textMain = ensureContrast(
            textMainRaw,
            [bgPaper, bgPanel, bgCard, inputBg],
            7,
            isDark ? 'light' : 'dark'
        );
        const textMutedRaw = isDark ? mixColors('#A9B6AC', base, 0.84) : mixColors('#5A655B', base, 0.86);
        const textMuted = ensureContrast(
            textMutedRaw,
            [bgPaper, bgPanel, bgCard, inputBg],
            4.5,
            isDark ? 'light' : 'dark'
        );
        const titleColor = ensureContrast(
            accent,
            [bgPanel, surfaceCream, bgCard, bgPaper],
            4.5,
            isDark ? 'light' : 'dark'
        );

        // Foco de inputs y controles
        const focusRaw = mixColors(base, accent, 0.5);
        const focusColor = ensureContrast(
            focusRaw,
            [inputBg, bgCard, bgPanel, bgPaper],
            3,
            isDark ? 'light' : 'dark'
        );

        // Botones: primario con acento, secundario con color base
        let btnPrimaryBg = accent;
        let btnSecondaryBg = base;
        if (isDark) {
            btnPrimaryBg = ensureContrast(mixColors(accent, '#FFFFFF', 0.88), [bgPanel], 2.2, 'light');
            btnSecondaryBg = ensureContrast(mixColors(base, '#FFFFFF', 0.88), [bgPanel], 2.2, 'light');
        } else {
            btnPrimaryBg = ensureContrast(accent, [bgPanel], 1.25, 'dark');
            btnSecondaryBg = ensureContrast(base, [bgPanel], 1.25, 'dark');
        }
        if (state.modoEstilo === 'solido') {
            // En modo sólido base y acento son el mismo color: suavizamos el
            // botón secundario para conservar la jerarquía visual.
            btnSecondaryBg = mixColors(base, '#FFFFFF', 0.60);
            if (!isDark) btnSecondaryBg = ensureContrast(btnSecondaryBg, [bgPanel], 1.25, 'dark');
        }
        const btnPrimaryText = pickTextColor(btnPrimaryBg);
        const btnSecondaryText = pickTextColor(btnSecondaryBg);

        // Encabezados de día y píldora de estado
        const dayText = pickTextColor(sageSoft);
        const pillText = dayText;

        // Badges de modalidad (siempre legibles sobre su propia píldora)
        const badgePresencialBg = mixColors('#FFFFFF', base, 0.66);
        const badgePresencialText = ensureContrast(
            mixColors(accent, '#000000', 0.85),
            [badgePresencialBg],
            4.5,
            'dark'
        );
        const badgeVirtualBg = mixColors('#FFFFFF', accent, 0.76);
        const badgeVirtualText = ensureContrast(
            mixColors(accent, '#000000', 0.75),
            [badgeVirtualBg],
            4.5,
            'dark'
        );

        // Sombra
        const shadowBase = mixColors(accent, '#000000', 0.70);
        const shadowRgb = hexToRgb(shadowBase);
        const shadowSoft = isDark
            ? '0 12px 30px -14px rgba(0, 0, 0, 0.65)'
            : `0 10px 28px -14px rgba(${shadowRgb.r}, ${shadowRgb.g}, ${shadowRgb.b}, 0.28)`;

        const tokens = {
            '--bg-paper': bgPaper,
            '--bg-panel': bgPanel,
            '--bg-card': bgCard,
            '--surface-cream': surfaceCream,
            '--sage-soft': sageSoft,
            '--sage-mid': focusColor,
            '--olive-dark': titleColor,
            '--text-main': textMain,
            '--text-muted': textMuted,
            '--border-color': borderColor,
            '--input-bg': inputBg,
            '--row-hover': rowHover,
            '--shadow-soft': shadowSoft,
            '--btn-primary-bg': btnPrimaryBg,
            '--btn-primary-text': btnPrimaryText,
            '--btn-secondary-bg': btnSecondaryBg,
            '--btn-secondary-text': btnSecondaryText,
            '--day-text': dayText,
            '--pill-text': pillText,
            '--badge-presencial-bg': badgePresencialBg,
            '--badge-presencial-text': badgePresencialText,
            '--badge-virtual-bg': badgeVirtualBg,
            '--badge-virtual-text': badgeVirtualText
        };

        Object.entries(tokens).forEach(([name, value]) => body.style.setProperty(name, value));
    }

    function applyHeaderStyle() {
        if (!headerElement) return;
        const base = normalizeHex(state.colorPresencialOverride, DEFAULT_STYLE.colorPresencialOverride);
        const accent = state.modoEstilo === 'solido'
            ? base
            : normalizeHex(state.colorVirtualOverride, DEFAULT_STYLE.colorVirtualOverride);
        if (state.modoEstilo === 'solido') {
            headerElement.style.background = base;
            headerElement.style.color = pickTextColor(base);
        } else {
            headerElement.style.background = `linear-gradient(${state.gradDirection}, ${base}, ${accent})`;
            headerElement.style.color = pickGradientText(base, accent);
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
                    <td data-label="Asignatura"><strong>${escapeHtml(m.nombre)}</strong></td>
                    <td data-label="Hora">${escapeHtml(m.hora)}</td>
                    <td data-label="Aula">${escapeHtml(m.aula)}</td>
                    <td data-label="Modalidad"><span class="${badgeClass}">${escapeHtml(m.modalidad)}</span></td>
                    <td class="action-cell" data-label="Acciones">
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
        if (gradColor1) gradColor1.value = state.colorPresencialOverride;
        applyHeaderStyle();
        applyPalette();
        saveToStorage();
    });

    function updateGradient() {
        state.modoEstilo = 'gradiente';
        state.colorPresencialOverride = gradColor1?.value || DEFAULT_STYLE.colorPresencialOverride;
        state.colorVirtualOverride = gradColor2?.value || DEFAULT_STYLE.colorVirtualOverride;
        state.gradDirection = gradDirection?.value || DEFAULT_STYLE.gradDirection;
        if (colorSolid) colorSolid.value = state.colorPresencialOverride;
        applyHeaderStyle();
        applyPalette();
        saveToStorage();
    }

    gradColor1?.addEventListener('input', updateGradient);
    gradColor2?.addEventListener('input', updateGradient);
    gradDirection?.addEventListener('change', updateGradient);

    btnDarkMode?.addEventListener('click', () => {
        state.darkMode = !state.darkMode;
        applyThemeMode();
        applyPalette();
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
