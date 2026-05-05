/**
 * Personalizador de Relojes — Launcher
 *
 * Lightweight script (~2KB) that handles the "Personalizar" button click.
 * Dynamically loads Fabric.js, editor CSS, and the main editor module.
 * This is the ONLY JS file loaded on the product page by default.
 */
(function () {
    'use strict';

    let editorLoaded = false;
    let loadingInProgress = false;

    /**
     * Dynamically load a CSS file.
     */
    function loadCSS(href) {
        return new Promise(function (resolve) {
            const link  = document.createElement('link');
            link.rel    = 'stylesheet';
            link.href   = href;
            link.onload = resolve;
            document.head.appendChild(link);
        });
    }

    /**
     * Dynamically load a JS file.
     */
    function loadScript(src) {
        return new Promise(function (resolve, reject) {
            const script  = document.createElement('script');
            script.src    = src;
            script.async  = true;
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
        });
    }

    /**
     * Load all editor assets sequentially.
     */
    async function loadEditor() {
        if (editorLoaded || loadingInProgress) return;
        loadingInProgress = true;

        const config = window.prConfig || {};
        const pluginUrl = config.pluginUrl || '';

        try {
            // 1. Load editor CSS.
            await loadCSS(pluginUrl + 'public/css/pr-editor.css');

            // 2. Load Fabric.js from CDN.
            if (typeof fabric === 'undefined') {
                await loadScript(config.fabricCdnUrl || 'https://cdnjs.cloudflare.com/ajax/libs/fabric.js/5.3.1/fabric.min.js');
            }

            // 3. Load the main editor.
            await loadScript(pluginUrl + 'public/js/pr-editor.js');

            // 4. Load tool modules.
            await Promise.all([
                loadScript(pluginUrl + 'public/js/pr-tools-text.js'),
                loadScript(pluginUrl + 'public/js/pr-tools-stickers.js'),
                loadScript(pluginUrl + 'public/js/pr-tools-drawing.js'),
                loadScript(pluginUrl + 'public/js/pr-tools-photo.js'),
                loadScript(pluginUrl + 'public/js/pr-export.js'),
            ]);

            editorLoaded = true;
        } catch (err) {
            console.error('[PR] Error loading editor assets:', err);
        }

        loadingInProgress = false;
    }

    /**
     * Handle "Personalizar" button click.
     */
    function onCustomizeClick(e) {
        e.preventDefault();

        const btn = e.currentTarget;
        btn.classList.add('pr-loading');

        loadEditor().then(function () {
            btn.classList.remove('pr-loading');

            // Open the editor modal.
            if (typeof window.PREditor !== 'undefined' && window.PREditor.open) {
                const productId = btn.getAttribute('data-product-id');
                window.PREditor.open(productId);
            } else {
                console.error('[PR] Editor module not found.');
            }
        });
    }

    /**
     * Initialize on DOM ready.
     */
    function init() {
        const btn = document.getElementById('pr-customize-btn');
        if (btn) {
            btn.addEventListener('click', onCustomizeClick);
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
