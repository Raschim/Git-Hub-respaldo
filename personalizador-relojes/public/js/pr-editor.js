/**
 * Personalizador de Relojes — Main Editor
 */
(function () {
    'use strict';

    const config = window.prConfig || {};
    let canvas = null;
    let currentSurface = 'tapa';
    let productId = null;
    const CANVAS_SIZE = 500;
    let designState = { tapa: null, caja: null, tapa_interior: null };
    
    // History State
    let history = [];
    let historyIndex = -1;
    let isHistoryAction = false;

    function buildModalHTML() {
        return '<div class="pr-modal" role="dialog" aria-modal="true">'
            + '<div class="pr-modal__header">'
            + '<h2 class="pr-modal__title"><span class="pr-modal__title-icon">\u231A</span> Personalizador de Relojes</h2>'
            + '<button class="pr-modal__close" id="pr-close-btn" title="Cerrar">&times;</button>'
            + '</div>'
            + '<div class="pr-surface-selector" style="flex-wrap: wrap;">'
            + '<button class="pr-surface-btn active" data-surface="tapa" id="pr-surface-tapa">\u2B55 Diseño para Tapa del Reloj</button>'
            + '<button class="pr-surface-btn" data-surface="caja" id="pr-surface-caja">\u2B1C Diseño para la parte de afuera de la Caja</button>'
            + '<button class="pr-surface-btn" data-surface="tapa_interior" id="pr-surface-tapa-interior">\uD83D\uDCF7 Foto por dentro de la Caja de Reloj</button>'
            + '</div>'
            + '<div class="pr-modal__body">'
            + '<div class="pr-canvas-area">'
            
            // History and Delete Controls
            + '<div class="pr-history-controls">'
            + '<button class="pr-history-btn" id="pr-undo-btn" title="Deshacer" disabled>&#8630;</button>'
            + '<button class="pr-history-btn" id="pr-redo-btn" title="Rehacer" disabled>&#8631;</button>'
            + '<div class="pr-history-divider"></div>'
            + '<button class="pr-history-btn pr-delete-obj-btn" id="pr-delete-obj-btn" title="Eliminar Seleccionado" disabled>&#128465;</button>'
            + '</div>'
            
            + '<div class="pr-canvas-wrapper pr-mode-tapa" id="pr-canvas-wrapper"><canvas id="pr-canvas"></canvas></div></div>'
            + '<div class="pr-toolbar">'
            + '<div class="pr-toolbar__tabs">'
            + '<button class="pr-toolbar__tab active" data-tab="text" id="pr-tab-text"><span class="pr-toolbar__tab-icon">T</span>Texto</button>'
            + '<button class="pr-toolbar__tab" data-tab="stickers" id="pr-tab-stickers"><span class="pr-toolbar__tab-icon">\u2B50</span>Stickers</button>'
            + '<button class="pr-toolbar__tab" data-tab="drawing" id="pr-tab-drawing"><span class="pr-toolbar__tab-icon">\u270F</span>Dibujo</button>'
            + '<button class="pr-toolbar__tab" data-tab="photo" id="pr-tab-photo" style="display:none;"><span class="pr-toolbar__tab-icon">\uD83D\uDCF7</span>Foto</button>'
            + '</div>'
            + '<div class="pr-toolbar__panel active" id="pr-panel-text"></div>'
            + '<div class="pr-toolbar__panel" id="pr-panel-stickers"></div>'
            + '<div class="pr-toolbar__panel" id="pr-panel-drawing"></div>'
            + '<div class="pr-toolbar__panel" id="pr-panel-photo"></div>'
            + '</div></div>'
            + '<div class="pr-modal__footer">'
            + '<div class="pr-modal__footer-info" id="pr-price-info">Costo: <strong>$' + (config.cost || 150) + ' MXN</strong></div>'
            + '<div class="pr-modal__actions">'
            + '<button class="pr-btn pr-btn--danger" id="pr-clear-btn">Limpiar todo</button>'
            + '<button class="pr-btn pr-btn--secondary" id="pr-cancel-btn">Cancelar</button>'
            + '<button class="pr-btn pr-btn--primary" id="pr-save-btn">\uD83D\uDCBE Guardar dise\u00F1o</button>'
            + '</div></div></div>';
    }

    function updatePricingUI() {
        if (!canvas) return;
        var tapaHasDesign = currentSurface === 'tapa' ? canvas.getObjects().length > 0 : (designState.tapa && designState.tapa.objects && designState.tapa.objects.length > 0);
        var cajaHasDesign = currentSurface === 'caja' ? canvas.getObjects().length > 0 : (designState.caja && designState.caja.objects && designState.caja.objects.length > 0);
        var tapaIntHasDesign = currentSurface === 'tapa_interior' ? canvas.getObjects().length > 0 : (designState.tapa_interior && designState.tapa_interior.objects && designState.tapa_interior.objects.length > 0);
        
        var count = (tapaHasDesign ? 1 : 0) + (cajaHasDesign ? 1 : 0) + (tapaIntHasDesign ? 1 : 0);
        var totalCost = (config.cost || 150) * (count === 0 ? 1 : count);
        
        var text = 'Superficies diseñadas: ' + count + ' | <strong>Total: $'+totalCost+' MXN</strong>';
        
        var priceInfo = document.getElementById('pr-price-info');
        if (priceInfo) priceInfo.innerHTML = text;
    }
    
    // --- History Logic ---
    function saveHistory() {
        if (isHistoryAction) return;
        var json = JSON.stringify(canvas.toJSON());
        history = history.slice(0, historyIndex + 1);
        history.push(json);
        historyIndex = history.length - 1;
        updateHistoryButtons();
    }
    
    function undo() {
        if (historyIndex > 0) {
            isHistoryAction = true;
            historyIndex--;
            canvas.loadFromJSON(history[historyIndex], function() {
                canvas.requestRenderAll();
                isHistoryAction = false;
                updateHistoryButtons();
                updatePricingUI();
            });
        }
    }
    
    function redo() {
        if (historyIndex < history.length - 1) {
            isHistoryAction = true;
            historyIndex++;
            canvas.loadFromJSON(history[historyIndex], function() {
                canvas.requestRenderAll();
                isHistoryAction = false;
                updateHistoryButtons();
                updatePricingUI();
            });
        }
    }
    
    function updateHistoryButtons() {
        var undoBtn = document.getElementById('pr-undo-btn');
        var redoBtn = document.getElementById('pr-redo-btn');
        if (undoBtn) undoBtn.disabled = historyIndex <= 0;
        if (redoBtn) redoBtn.disabled = historyIndex >= history.length - 1;
    }
    
    function deleteSelected() {
        var active = canvas.getActiveObjects();
        if (active.length) {
            canvas.discardActiveObject();
            active.forEach(function(object) {
                canvas.remove(object);
            });
            saveHistory();
        }
    }

    function initCanvas() {
        canvas = new fabric.Canvas('pr-canvas', {
            width: CANVAS_SIZE, height: CANVAS_SIZE,
            backgroundColor: '#ffffff', selection: true, preserveObjectStacking: true,
        });
        updateCanvasClip();
        window.PREditor.canvas = canvas;
        window.PREditor.CANVAS_SIZE = CANVAS_SIZE;
        
        // Initial history state
        history = [];
        historyIndex = -1;
        saveHistory();

        // Keyboard delete
        document.addEventListener('keydown', function (e) {
            if ((e.key === 'Delete' || e.key === 'Backspace') && canvas) {
                var active = canvas.getActiveObject();
                if (active && active.type !== 'i-text') {
                    deleteSelected();
                } else if (active && active.type === 'i-text' && !active.isEditing) {
                    deleteSelected();
                }
            }
        });
        
        // Setup Delete button UI updates
        canvas.on('selection:created', function() { 
            var btn = document.getElementById('pr-delete-obj-btn');
            if (btn) btn.disabled = false; 
        });
        canvas.on('selection:updated', function() { 
            var btn = document.getElementById('pr-delete-obj-btn');
            if (btn) btn.disabled = false;
        });
        canvas.on('selection:cleared', function() { 
            var btn = document.getElementById('pr-delete-obj-btn');
            if (btn) btn.disabled = true;
        });

        // Auto-save history on modifications
        canvas.on('object:added', function() { updatePricingUI(); saveHistory(); });
        canvas.on('object:modified', function() { saveHistory(); });
        canvas.on('object:removed', function() { updatePricingUI(); saveHistory(); });
        updatePricingUI();
    }

    function updateCanvasClip() {
        var wrapper = document.getElementById('pr-canvas-wrapper');
        canvas.clipPath = null;
        canvas.setBackgroundImage(null, canvas.renderAll.bind(canvas));

        if (currentSurface === 'tapa') {
            wrapper.className = 'pr-canvas-wrapper pr-mode-tapa';
            canvas.clipPath = new fabric.Circle({
                radius: CANVAS_SIZE / 2, left: CANVAS_SIZE / 2, top: CANVAS_SIZE / 2,
                originX: 'center', originY: 'center', absolutePositioned: true,
            });
        } else if (currentSurface === 'tapa_interior') {
            // Cuadrado limpio, sin fondo de madera, para que la foto se vea directamente
            wrapper.className = 'pr-canvas-wrapper pr-mode-caja';
            canvas.clipPath = null;
        } else {
            wrapper.className = 'pr-canvas-wrapper pr-mode-caja';
        }
        canvas.requestRenderAll();
    }

    function initTabs() {
        var tabs = document.querySelectorAll('.pr-toolbar__tab');
        var panels = document.querySelectorAll('.pr-toolbar__panel');
        tabs.forEach(function (tab) {
            tab.addEventListener('click', function () {
                if (tab.classList.contains('disabled')) return;
                var target = tab.getAttribute('data-tab');
                tabs.forEach(function (t) { t.classList.remove('active'); });
                panels.forEach(function (p) { p.classList.remove('active'); });
                tab.classList.add('active');
                document.getElementById('pr-panel-' + target).classList.add('active');
                if (target !== 'drawing' && canvas) canvas.isDrawingMode = false;
            });
        });
    }

    function initSurfaceSelector() {
        var buttons = document.querySelectorAll('.pr-surface-btn');
        buttons.forEach(function (btn) {
            btn.addEventListener('click', function () {
                var ns = btn.getAttribute('data-surface');
                if (ns === currentSurface) return;
                
                // Guardar estado actual
                if (canvas) {
                    designState[currentSurface] = canvas.toJSON();
                    canvas.clear();
                    canvas.backgroundColor = '#ffffff';
                }

                currentSurface = ns;
                buttons.forEach(function (b) { b.classList.remove('active'); });
                btn.classList.add('active');
                
                // Show/Hide tabs based on surface
                var textTab = document.getElementById('pr-tab-text');
                var stickersTab = document.getElementById('pr-tab-stickers');
                var drawTab = document.getElementById('pr-tab-drawing');
                var photoTab = document.getElementById('pr-tab-photo');
                
                if (currentSurface === 'tapa_interior') {
                    textTab.style.display = 'none';
                    stickersTab.style.display = 'none';
                    drawTab.style.display = 'none';
                    photoTab.style.display = '';
                    photoTab.click();
                    // Re-inicializar foto tool cuando se activa la pestaña
                    setTimeout(function() {
                        if (window.PRToolsPhoto) window.PRToolsPhoto.init();
                    }, 100);
                } else {
                    textTab.style.display = '';
                    stickersTab.style.display = '';
                    drawTab.style.display = '';
                    photoTab.style.display = 'none';
                    if(photoTab.classList.contains('active')) {
                        textTab.click();
                    }
                }
                
                updateCanvasClip();
                
                // Cargar estado si existe
                if (designState[currentSurface]) {
                    isHistoryAction = true;
                    canvas.loadFromJSON(designState[currentSurface], function () {
                        canvas.requestRenderAll();
                        isHistoryAction = false;
                        history = [];
                        historyIndex = -1;
                        saveHistory();
                    });
                } else {
                    history = [];
                    historyIndex = -1;
                    saveHistory();
                }
            });
        });
    }

    function initActions() {
        document.getElementById('pr-close-btn').addEventListener('click', close);
        document.getElementById('pr-cancel-btn').addEventListener('click', close);
        document.getElementById('pr-modal-root').addEventListener('click', function (e) {
            if (e.target.id === 'pr-modal-root') close();
        });
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
        
        // History buttons
        document.getElementById('pr-undo-btn').addEventListener('click', undo);
        document.getElementById('pr-redo-btn').addEventListener('click', redo);
        document.getElementById('pr-delete-obj-btn').addEventListener('click', deleteSelected);
        
        document.getElementById('pr-clear-btn').addEventListener('click', function () {
            if (confirm('¿Limpiar todo el diseño en todas las superficies?')) {
                if (canvas) {
                    canvas.clear();
                    canvas.backgroundColor = '#ffffff';
                    updateCanvasClip();
                    canvas.requestRenderAll();
                    history = [];
                    historyIndex = -1;
                    saveHistory();
                }
                designState = { tapa: null, caja: null, tapa_interior: null };
                updatePricingUI();
                if (window.PRToolsText && window.PRToolsText.resetCounter) window.PRToolsText.resetCounter();
            }
        });
        document.getElementById('pr-save-btn').addEventListener('click', function () {
            if (canvas) {
                designState[currentSurface] = canvas.toJSON();
            }
            if (window.PRExport && window.PRExport.save) window.PRExport.save(canvas, currentSurface, productId, designState);
        });
    }

    function open(pid) {
        productId = pid;
        var root = document.getElementById('pr-modal-root');
        root.innerHTML = buildModalHTML();
        root.style.display = '';
        root.setAttribute('aria-hidden', 'false');
        
        // Bloqueo de scroll móvil absoluto
        document.body.classList.add('pr-modal-open');
        
        initCanvas(); initTabs(); initSurfaceSelector(); initActions();
        setTimeout(function () {
            if (window.PRToolsText) window.PRToolsText.init();
            if (window.PRToolsStickers) window.PRToolsStickers.init();
            if (window.PRToolsDrawing) window.PRToolsDrawing.init();
            if (window.PRToolsPhoto) window.PRToolsPhoto.init();
            if (window.PRExport) window.PRExport.init();
        }, 50);
    }

    function close() {
        var root = document.getElementById('pr-modal-root');
        root.style.display = 'none';
        root.setAttribute('aria-hidden', 'true');
        root.innerHTML = '';
        document.body.classList.remove('pr-modal-open');
    }

    // Expose API
    window.PREditor = {
        open: open,
        close: close,
        toast: function(msg, type) {
            alert(msg);
        }
    };
})();
