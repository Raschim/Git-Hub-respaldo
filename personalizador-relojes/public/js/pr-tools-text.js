/**
 * Personalizador de Relojes — Text Tool (Direct Canvas Edit)
 */
(function () {
    'use strict';

    var config = window.prConfig || {};
    var maxChars = config.maxChars || 50;
    var stickerBlock = config.stickerBlock || 20;
    var totalChars = 0;

    var FONTS = [
        { name: 'Pacifico',        label: 'Pacifico (Estilo Playa)' },
        { name: 'Lobster',         label: 'Lobster (Decorativa Bold)' },
        { name: 'Satisfy',         label: 'Satisfy (Caligrafía)' },
        { name: 'Great Vibes',     label: 'Great Vibes (Romántica)' },
        { name: 'Allura',          label: 'Allura (Firma Elegante)' },
        { name: 'Dancing Script',  label: 'Dancing Script (Cursiva)' },
        { name: 'Caveat',          label: 'Caveat (Manuscrita)' },
        { name: 'Raleway',         label: 'Raleway (Moderna)' },
    ];

    var fontsLoaded = false;

    function loadGoogleFonts() {
        // Las fuentes se cargan desde Google Fonts via CSS @import,
        // solo forzamos la carga para tenerlas en caché del navegador.
        if (!document.fonts) return;
        FONTS.forEach(function(f) {
            document.fonts.load('16px "' + f.name + '"');
        });
    }

    function buildPanel() {
        var panel = document.getElementById('pr-panel-text');
        if (!panel) return;

        panel.innerHTML =
            '<button class="pr-add-text-btn" id="pr-add-text-btn">'
            + '<span>+ Añadir Nuevo Texto</span>'
            + '</button>'
            + '<div class="pr-control-group" style="text-align: right; margin-top: -10px; margin-bottom: 20px;">'
            + '<div class="pr-char-counter" id="pr-char-counter" style="font-size:11px; color:#94a3b8;">0 / ' + maxChars + ' caracteres</div>'
            + '</div>'
            + '<div class="pr-control-group">'
            + '<label class="pr-control-label">Fuente</label>'
            + '<select class="pr-control-select" id="pr-font-select" style="font-family: inherit;">'
            + FONTS.map(function (f) { return '<option value="' + f.name + '" style="font-family: \'' + f.name + '\'">' + f.label + '</option>'; }).join('')
            + '</select>'
            + '</div>'
            + '<div class="pr-control-group">'
            + '<label class="pr-control-label">Alineación</label>'
            + '<div class="pr-align-buttons">'
            + '<button class="pr-align-btn active" id="pr-align-left" data-align="left" title="Izquierda">&#8676;</button>'
            + '<button class="pr-align-btn" id="pr-align-center" data-align="center" title="Centro">&#8801;</button>'
            + '<button class="pr-align-btn" id="pr-align-right" data-align="right" title="Derecha">&#8677;</button>'
            + '</div>'
            + '</div>'
            + '<div class="pr-control-group">'
            + '<label class="pr-control-label">Tamaño</label>'
            + '<input type="range" class="pr-control-range" id="pr-font-size" min="12" max="120" value="36">'
            + '<div class="pr-range-values"><span>12px</span><span id="pr-size-val">36px</span><span>120px</span></div>'
            + '</div>'
            + '<div class="pr-control-group">'
            + '<label class="pr-control-label">Rotación</label>'
            + '<input type="range" class="pr-control-range" id="pr-text-rotation" min="0" max="360" value="0">'
            + '<div class="pr-range-values"><span>0°</span><span id="pr-rot-val">0°</span><span>360°</span></div>'
            + '</div>';
    }

    function updateCharCount() {
        var canvas = window.PREditor.canvas;
        if (!canvas) return;

        totalChars = 0;
        canvas.getObjects().forEach(function (obj) {
            if (obj.type === 'i-text') {
                totalChars += obj.text.length;
            }
        });

        var counter = document.getElementById('pr-char-counter');
        if (counter) {
            counter.textContent = totalChars + ' / ' + maxChars + ' caracteres';
            counter.className = 'pr-char-counter';
            if (totalChars > maxChars * 0.8) counter.classList.add('warning');
            if (totalChars >= maxChars) counter.classList.add('danger');
        }

        // Block/unblock stickers tab.
        var stickersTab = document.getElementById('pr-tab-stickers');
        if (stickersTab) {
            if (totalChars > stickerBlock) {
                stickersTab.classList.add('disabled');
                stickersTab.title = config.i18n ? config.i18n.stickersBlocked : 'Stickers bloqueados';
            } else {
                stickersTab.classList.remove('disabled');
                stickersTab.title = '';
            }
        }
    }

    function bindEvents() {
        var addBtn = document.getElementById('pr-add-text-btn');
        var fontSel = document.getElementById('pr-font-select');
        var sizeRange = document.getElementById('pr-font-size');
        var rotRange = document.getElementById('pr-text-rotation');
        var canvas = window.PREditor.canvas;

        // *** CLAVE: guardamos referencia al último objeto de texto activo.
        // Esto es necesario porque al hacer clic en los controles HTML (select, range),
        // Fabric.js pierde el foco y getActiveObject() devuelve null.
        var lastActiveText = null;

        function getTarget() {
            // Primero intentamos el objeto activo actual
            var active = canvas.getActiveObject();
            if (active && active.type === 'i-text') {
                lastActiveText = active;
                return active;
            }
            // Si no hay activo, usamos el último guardado
            if (lastActiveText && canvas.contains(lastActiveText)) {
                return lastActiveText;
            }
            return null;
        }

        // Guardar referencia cada vez que se selecciona un texto
        canvas.on('selection:created', function(e) {
            if (e.selected && e.selected.length === 1 && e.selected[0].type === 'i-text') {
                lastActiveText = e.selected[0];
                fontSel.value = lastActiveText.fontFamily;
                sizeRange.value = lastActiveText.fontSize;
                rotRange.value = Math.round(lastActiveText.angle);
                document.getElementById('pr-size-val').textContent = sizeRange.value + 'px';
                document.getElementById('pr-rot-val').textContent = rotRange.value + '\u00B0';
                syncAlignButtons(lastActiveText.textAlign || 'left');
            }
        });
        canvas.on('selection:updated', function(e) {
            if (e.selected && e.selected.length === 1 && e.selected[0].type === 'i-text') {
                lastActiveText = e.selected[0];
                fontSel.value = lastActiveText.fontFamily;
                sizeRange.value = lastActiveText.fontSize;
                rotRange.value = Math.round(lastActiveText.angle);
                document.getElementById('pr-size-val').textContent = sizeRange.value + 'px';
                document.getElementById('pr-rot-val').textContent = rotRange.value + '\u00B0';
                syncAlignButtons(lastActiveText.textAlign || 'left');
            }
        });
        canvas.on('selection:cleared', function() {
            // No limpiamos lastActiveText para que siga siendo accesible
        });

        // Alineación de texto
        function syncAlignButtons(align) {
            document.querySelectorAll('.pr-align-btn').forEach(function(btn) {
                btn.classList.toggle('active', btn.getAttribute('data-align') === align);
            });
        }

        document.querySelectorAll('.pr-align-btn').forEach(function(btn) {
            btn.addEventListener('mousedown', function() {
                // Guardar objeto activo ANTES de perder foco
                var current = canvas.getActiveObject();
                if (current && current.type === 'i-text') lastActiveText = current;
            });
            btn.addEventListener('click', function() {
                var align = btn.getAttribute('data-align');
                var target = getTarget();
                if (target) {
                    target.set('textAlign', align);
                    canvas.requestRenderAll();
                }
                syncAlignButtons(align);
            });
        });

        // Cambio de fuente: usa getTarget() en lugar de getActiveObject()
        fontSel.addEventListener('mousedown', function() {
            // Guardar el objeto activo ANTES de que el select robe el foco
            var current = canvas.getActiveObject();
            if (current && current.type === 'i-text') {
                lastActiveText = current;
            }
        });

        fontSel.addEventListener('change', function () {
            var target = getTarget();
            if (target) {
                target.set('fontFamily', fontSel.value);
                canvas.requestRenderAll();
                // Re-renderizado adicional para que la fuente cargue correctamente
                if (document.fonts) {
                    document.fonts.load('40px "' + fontSel.value + '"').then(function() {
                        target.set('fontFamily', fontSel.value);
                        canvas.requestRenderAll();
                    });
                }
            }
        });

        // Tamaño: también usa getTarget()
        sizeRange.addEventListener('input', function () {
            document.getElementById('pr-size-val').textContent = sizeRange.value + 'px';
            var target = getTarget();
            if (target) {
                target.set('fontSize', parseInt(sizeRange.value));
                canvas.requestRenderAll();
            }
        });

        // Rotación: también usa getTarget()
        rotRange.addEventListener('input', function () {
            document.getElementById('pr-rot-val').textContent = rotRange.value + '\u00B0';
            var target = getTarget();
            if (target) {
                target.set('angle', parseInt(rotRange.value));
                canvas.requestRenderAll();
            }
        });

        // Añadir texto nuevo al canvas
        addBtn.addEventListener('click', function () {
            if (totalChars >= maxChars) {
                alert('Máximo de ' + maxChars + ' caracteres alcanzado.');
                return;
            }

            var CS = window.PREditor.CANVAS_SIZE;
            var textObj = new fabric.IText('Tu texto', {
                left: CS / 2,
                top: CS / 2,
                originX: 'center',
                originY: 'center',
                fontFamily: fontSel.value,
                fontSize: parseInt(sizeRange.value),
                fill: '#000000',
                angle: parseInt(rotRange.value),
                editable: true,
                cursorColor: '#f59e0b',
                editingBorderColor: '#f59e0b',
                transparentCorners: false,
                cornerColor: '#f59e0b',
                borderColor: '#f59e0b'
            });

            textObj.on('changed', function () {
                updateCharCount();
                if (totalChars > maxChars) {
                    textObj.text = textObj.text.substring(0, textObj.text.length - (totalChars - maxChars));
                    canvas.requestRenderAll();
                    updateCharCount();
                }
            });

            canvas.add(textObj);
            canvas.setActiveObject(textObj);
            lastActiveText = textObj; // <-- guardar referencia
            canvas.requestRenderAll();
            textObj.enterEditing();
            textObj.selectAll();
            updateCharCount();
        });

        // Escuchar cambios de texto para actualizar contador
        canvas.on('object:modified', updateCharCount);
        canvas.on('object:removed', function() {
            if (lastActiveText && !canvas.contains(lastActiveText)) {
                lastActiveText = null;
            }
            updateCharCount();
        });
        canvas.on('text:changed', updateCharCount);
    }

    window.PRToolsText = {
        init: function () {
            loadGoogleFonts();
            buildPanel();
            bindEvents();
            updateCharCount();
        },
        resetCounter: function () {
            totalChars = 0;
            updateCharCount();
        },
        getCharCount: function () { return totalChars; },
    };
})();
