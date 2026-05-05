/**
 * Personalizador de Relojes — Drawing Tool
 *
 * Free-hand drawing with brush size, color, and eraser.
 */
(function () {
    'use strict';

    function buildPanel() {
        var panel = document.getElementById('pr-panel-drawing');
        if (!panel) return;

        panel.innerHTML =
            '<button class="pr-drawing-toggle" id="pr-draw-toggle">\u270F\uFE0F Activar dibujo libre</button>'
            + '<div class="pr-control-group" style="margin-top:16px;">'
            + '<label class="pr-control-label">Grosor</label>'
            + '<input type="range" class="pr-control-range" id="pr-brush-size" min="1" max="30" value="3">'
            + '<div class="pr-range-values"><span>1px</span><span id="pr-brush-val">3px</span><span>30px</span></div>'
            + '</div>'
            + '<div class="pr-control-group">'
            + '<label class="pr-control-label">Color</label>'
            + '<div class="pr-color-row">'
            + '<input type="color" class="pr-color-picker" id="pr-brush-color" value="#000000">'
            + '<input type="text" class="pr-color-hex" id="pr-brush-hex" value="#000000">'
            + '</div></div>'
            + '<button class="pr-drawing-toggle" id="pr-eraser-toggle">\uD83E\uDDF9 Borrador</button>';
    }

    function bindEvents() {
        var canvas = window.PREditor.canvas;
        if (!canvas) return;

        var drawBtn = document.getElementById('pr-draw-toggle');
        var eraserBtn = document.getElementById('pr-eraser-toggle');
        var sizeRange = document.getElementById('pr-brush-size');
        var colorPicker = document.getElementById('pr-brush-color');
        var colorHex = document.getElementById('pr-brush-hex');
        var isErasing = false;

        drawBtn.addEventListener('click', function () {
            canvas.isDrawingMode = !canvas.isDrawingMode;
            isErasing = false;
            eraserBtn.classList.remove('active');

            if (canvas.isDrawingMode) {
                drawBtn.classList.add('active');
                drawBtn.textContent = '\u2714 Dibujo activo (clic para desactivar)';
                canvas.freeDrawingBrush = new fabric.PencilBrush(canvas);
                canvas.freeDrawingBrush.width = parseInt(sizeRange.value);
                canvas.freeDrawingBrush.color = colorPicker.value;
            } else {
                drawBtn.classList.remove('active');
                drawBtn.textContent = '\u270F\uFE0F Activar dibujo libre';
            }
        });

        eraserBtn.addEventListener('click', function () {
            if (!canvas.isDrawingMode) {
                // Activate drawing mode first.
                drawBtn.click();
            }
            isErasing = !isErasing;
            if (isErasing) {
                eraserBtn.classList.add('active');
                canvas.freeDrawingBrush.color = '#ffffff';
                canvas.freeDrawingBrush.width = Math.max(parseInt(sizeRange.value) * 3, 10);
            } else {
                eraserBtn.classList.remove('active');
                canvas.freeDrawingBrush.color = colorPicker.value;
                canvas.freeDrawingBrush.width = parseInt(sizeRange.value);
            }
        });

        sizeRange.addEventListener('input', function () {
            document.getElementById('pr-brush-val').textContent = sizeRange.value + 'px';
            if (canvas.freeDrawingBrush) {
                canvas.freeDrawingBrush.width = isErasing
                    ? Math.max(parseInt(sizeRange.value) * 3, 10)
                    : parseInt(sizeRange.value);
            }
        });

        colorPicker.addEventListener('input', function () {
            colorHex.value = colorPicker.value;
            if (canvas.freeDrawingBrush && !isErasing) {
                canvas.freeDrawingBrush.color = colorPicker.value;
            }
        });

        colorHex.addEventListener('change', function () {
            colorPicker.value = colorHex.value;
            if (canvas.freeDrawingBrush && !isErasing) {
                canvas.freeDrawingBrush.color = colorHex.value;
            }
        });
    }

    window.PRToolsDrawing = {
        init: function () {
            buildPanel();
            bindEvents();
        },
    };
})();
