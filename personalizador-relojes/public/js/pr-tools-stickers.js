/**
 * Personalizador de Relojes - Stickers v2
 * Lee datos base64 inyectados por PHP via prConfig.stickers
 * Cada sticker tiene: { name, src } donde src es data:image/png;base64,...
 */
(function () {
    'use strict';

    var config = window.prConfig || {};
    var CATS   = config.stickers || [];

    function init() {
        var panel = document.getElementById('pr-panel-stickers');
        if (!panel) return;

        if (!CATS.length) {
            panel.innerHTML = '<div style="padding:24px;text-align:center;color:#94a3b8;font-size:14px;">No hay stickers disponibles</div>';
            return;
        }

        // Build category tabs + grid container
        var html = '<div class="pr-stickers-cats">';
        for (var i = 0; i < CATS.length; i++) {
            var c = CATS[i];
            html += '<button class="pr-sticker-cat' + (i === 0 ? ' active' : '') + '" data-idx="' + i + '">' + c.label + '</button>';
        }
        html += '</div><div class="pr-stickers-grid" id="pr-stickers-grid"></div>';
        panel.innerHTML = html;

        // Render first category
        showCategory(0);

        // Tab click handlers
        var btns = panel.querySelectorAll('.pr-sticker-cat');
        for (var j = 0; j < btns.length; j++) {
            btns[j].addEventListener('click', function () {
                for (var k = 0; k < btns.length; k++) btns[k].classList.remove('active');
                this.classList.add('active');
                showCategory(parseInt(this.getAttribute('data-idx'), 10));
            });
        }
    }

    function showCategory(idx) {
        var grid = document.getElementById('pr-stickers-grid');
        if (!grid || !CATS[idx]) return;
        grid.innerHTML = '';

        var stickers = CATS[idx].stickers;
        for (var i = 0; i < stickers.length; i++) {
            (function (s) {
                var div = document.createElement('div');
                div.className = 'pr-sticker-item';

                var img = document.createElement('img');
                img.src = s.src;
                img.alt = s.name || '';
                img.title = s.name || '';

                div.appendChild(img);
                div.addEventListener('click', function () { addSticker(s.src); });
                grid.appendChild(div);
            })(stickers[i]);
        }
    }

    function addSticker(src) {
        var editor = window.PREditor;
        if (!editor || !editor.canvas) return;
        var CS = editor.CANVAS_SIZE || 500;

        fabric.Image.fromURL(src, function (img) {
            if (!img) return;
            var maxDim = Math.max(img.width, img.height);
            var scale  = (CS * 0.28) / maxDim;
            img.set({
                left: CS / 2,
                top: CS / 2,
                originX: 'center',
                originY: 'center',
                scaleX: scale,
                scaleY: scale,
                transparentCorners: false,
                cornerColor: '#f59e0b',
                borderColor: '#f59e0b'
            });
            editor.canvas.add(img);
            editor.canvas.setActiveObject(img);
            editor.canvas.requestRenderAll();
        }, { crossOrigin: 'anonymous' });
    }

    window.PRToolsStickers = { init: init };
})();
