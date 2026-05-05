/**
 * Personalizador de Relojes — Export Module
 *
 * Exports canvas as 2000×2000 PNG, sends to server via AJAX.
 * Handles previews, pricing, and original photo for email.
 */
(function () {
    'use strict';

    var config = window.prConfig || {};
    var EXPORT_SIZE = 2000;

    // Almacenamos las previews para mostrarlas en la página
    var savedPreviews = {};
    // Foto original a color (se guarda aparte)
    var originalColorPhoto = null;

    window.PRExport = {
        init: function () { },

        // Guardar referencia de la foto original a color
        setOriginalPhoto: function(dataUrl) {
            originalColorPhoto = dataUrl;
        },

        save: function (canvas, currentSurface, productId, designState) {
            if (!canvas) return;

            var saveBtn = document.getElementById('pr-save-btn');
            if (saveBtn) {
                saveBtn.disabled = true;
                saveBtn.textContent = 'Guardando...';
            }

            // Guardar estado actual en designState
            designState[currentSurface] = canvas.toJSON();

            var tapaHasDesign = (designState.tapa && designState.tapa.objects && designState.tapa.objects.length > 0);
            var cajaHasDesign = (designState.caja && designState.caja.objects && designState.caja.objects.length > 0);
            var tapaIntHasDesign = (designState.tapa_interior && designState.tapa_interior.objects && designState.tapa_interior.objects.length > 0);

            // Foto interior cuenta como personalización de caja
            var cajaOrInterior = cajaHasDesign || tapaIntHasDesign;

            if (!tapaHasDesign && !cajaOrInterior) {
                alert('No hay nada que guardar. Añade un diseño primero.');
                resetSaveBtn();
                return;
            }

            function getSurfaceDataURL(surfaceName) {
                return new Promise(function(resolve) {
                    var CS = canvas.getWidth();
                    if (currentSurface === surfaceName) {
                        var dataUrl = canvas.toDataURL({ format: 'png', quality: 1, multiplier: EXPORT_SIZE / CS });
                        savedPreviews[surfaceName] = canvas.toDataURL({ format: 'png', quality: 1, multiplier: 300 / CS });
                        resolve(dataUrl);
                    } else if (designState[surfaceName] && designState[surfaceName].objects && designState[surfaceName].objects.length > 0) {
                        var offCanvas = new fabric.Canvas(null, { width: CS, height: CS, backgroundColor: '#ffffff' });
                        if (surfaceName === 'tapa') {
                            offCanvas.clipPath = new fabric.Circle({
                                radius: CS / 2, left: CS / 2, top: CS / 2,
                                originX: 'center', originY: 'center', absolutePositioned: true
                            });
                        }
                        offCanvas.loadFromJSON(designState[surfaceName], function() {
                            offCanvas.requestRenderAll();
                            savedPreviews[surfaceName] = offCanvas.toDataURL({ format: 'png', quality: 1, multiplier: 300 / CS });
                            resolve(offCanvas.toDataURL({ format: 'png', quality: 1, multiplier: EXPORT_SIZE / CS }));
                        });
                    } else {
                        resolve(null);
                    }
                });
            }

            var uploads = [];

            if (tapaHasDesign) {
                uploads.push(getSurfaceDataURL('tapa').then(function(dataURL) {
                    if (dataURL) return uploadDesign(dataURL, 'tapa', productId);
                    return null;
                }));
            }
            if (cajaHasDesign) {
                uploads.push(getSurfaceDataURL('caja').then(function(dataURL) {
                    if (dataURL) return uploadDesign(dataURL, 'caja', productId);
                    return null;
                }));
            }
            if (tapaIntHasDesign) {
                uploads.push(getSurfaceDataURL('tapa_interior').then(function(dataURL) {
                    if (dataURL) return uploadDesign(dataURL, 'tapa_interior', productId, originalColorPhoto);
                    return null;
                }));
            }

            Promise.all(uploads).then(function(results) {
                results = results.filter(function(r) { return r !== null; });
                var failed = results.find(function(r) { return !r.success; });
                if (failed) {
                    alert('Error al guardar uno de los diseños.');
                    resetSaveBtn();
                    return;
                }

                alert('¡Diseño guardado exitosamente!');

                var form = document.querySelector('form.cart');
                if (form) {
                    form.querySelectorAll('.pr-hidden-field').forEach(function (f) { f.remove(); });
                    var numCustomizations = 0;
                    results.forEach(function(res, index) {
                        numCustomizations++;
                        appendHidden(form, 'pr_design_id_' + index, res.data.design_id);
                        appendHidden(form, 'pr_surface_' + index, res.data.surface);
                        appendHidden(form, 'pr_nonce_' + index, res.data.nonce);
                        // Guardar preview como campo oculto
                        var surfaceName = res.data.surface;
                        if (savedPreviews[surfaceName]) {
                            appendHidden(form, 'pr_preview_' + index, savedPreviews[surfaceName]);
                        }
                    });
                    appendHidden(form, 'pr_customizations_count', numCustomizations);
                    updateTotalPriceDisplay();
                    renderPreviewsOnPage();
                }

                setTimeout(function () {
                    window.PREditor.close();
                }, 1200);

            }).catch(function(err) {
                console.error(err);
                alert('Error de conexión al guardar.');
                resetSaveBtn();
            });

            function resetSaveBtn() {
                if (saveBtn) {
                    saveBtn.disabled = false;
                    saveBtn.textContent = '\uD83D\uDCBE Guardar dise\u00F1o';
                }
            }
        },
    };

    function uploadDesign(dataURL, surface, productId, originalPhoto) {
        var formData = new FormData();
        formData.append('action', 'pr_save_design');
        formData.append('nonce', config.nonce);
        formData.append('design_data', dataURL);
        formData.append('surface', surface);
        formData.append('product_id', productId);
        if (originalPhoto) {
            formData.append('original_photo', originalPhoto);
        }
        return fetch(config.ajaxUrl, { method: 'POST', body: formData }).then(function(r) { return r.json(); });
    }

    function appendHidden(form, name, value) {
        var input = document.createElement('input');
        input.type = 'hidden';
        input.name = name;
        input.value = value;
        input.className = 'pr-hidden-field';
        form.appendChild(input);
    }

    function renderPreviewsOnPage() {
        // Eliminar previews existentes
        var existing = document.getElementById('pr-designs-preview');
        if (existing) existing.remove();

        var form = document.querySelector('form.cart');
        if (!form) return;

        var countField = form.querySelector('input[name="pr_customizations_count"]');
        var count = countField ? parseInt(countField.value) : 0;
        if (count === 0) return;

        var surfaceNames = {
            'tapa': 'Tapa del Reloj',
            'caja': 'Exterior de la Caja',
            'tapa_interior': 'Interior de la Caja'
        };

        var container = document.createElement('div');
        container.id = 'pr-designs-preview';
        container.style.cssText = 'margin:20px 0; padding:20px; background:#f8f9fa; border-radius:16px; border:1px solid #e2e8f0;';

        var title = document.createElement('div');
        title.style.cssText = 'font-weight:700; font-size:16px; margin-bottom:14px; color:#1e293b; display:flex; align-items:center; gap:8px;';
        title.innerHTML = '🎨 Tus diseños personalizados';
        container.appendChild(title);

        var grid = document.createElement('div');
        grid.style.cssText = 'display:flex; gap:12px; flex-wrap:wrap;';

        for (var i = 0; i < count; i++) {
            var surfaceField = form.querySelector('input[name="pr_surface_' + i + '"]');
            var previewField = form.querySelector('input[name="pr_preview_' + i + '"]');
            if (!surfaceField) continue;

            var surfaceVal = surfaceField.value;
            var label = surfaceNames[surfaceVal] || surfaceVal;
            var previewSrc = previewField ? previewField.value : '';

            var card = document.createElement('div');
            card.style.cssText = 'flex:1; min-width:120px; max-width:200px; text-align:center; background:#fff; border-radius:12px; padding:10px; box-shadow:0 2px 8px rgba(0,0,0,0.08); cursor:pointer;';
            card.setAttribute('data-preview-src', previewSrc);

            if (previewSrc) {
                var img = document.createElement('img');
                img.src = previewSrc;
                img.alt = label;
                img.style.cssText = 'width:100%; border-radius:8px; aspect-ratio:1; object-fit:contain; background:#fff; margin-bottom:8px;';
                card.appendChild(img);
            }

            var cardLabel = document.createElement('div');
            cardLabel.style.cssText = 'font-size:12px; font-weight:600; color:#475569;';
            cardLabel.textContent = label;
            card.appendChild(cardLabel);

            // Click para ver en grande (especialmente útil en móvil)
            card.addEventListener('click', function() {
                var src = this.getAttribute('data-preview-src');
                if (!src) return;
                showFullPreview(src);
            });

            grid.appendChild(card);
        }

        container.appendChild(grid);

        // Insertar ANTES del botón de carrito
        var addToCartBtn = form.querySelector('.single_add_to_cart_button');
        if (addToCartBtn) {
            addToCartBtn.parentNode.insertBefore(container, addToCartBtn);
        } else {
            form.insertBefore(container, form.firstChild);
        }
    }

    function showFullPreview(src) {
        // Overlay de preview en pantalla completa
        var overlay = document.createElement('div');
        overlay.style.cssText = 'position:fixed; inset:0; z-index:9999999; background:rgba(0,0,0,0.85); display:flex; align-items:center; justify-content:center; cursor:pointer; backdrop-filter:blur(6px);';
        overlay.addEventListener('click', function() { overlay.remove(); });

        var img = document.createElement('img');
        img.src = src;
        img.style.cssText = 'max-width:90vw; max-height:90vh; border-radius:16px; box-shadow:0 20px 60px rgba(0,0,0,0.5);';
        overlay.appendChild(img);

        var closeHint = document.createElement('div');
        closeHint.style.cssText = 'position:absolute; top:20px; right:20px; background:rgba(255,255,255,0.15); color:#fff; padding:10px 20px; border-radius:50px; font-size:14px; font-weight:500;';
        closeHint.textContent = '✕ Toca para cerrar';
        overlay.appendChild(closeHint);

        document.body.appendChild(overlay);
    }

    function updateTotalPriceDisplay() {
        var display = document.getElementById('pr-total-price-display');
        var btn = document.getElementById('pr-customize-btn');
        var form = document.querySelector('form.cart');
        if (!display || !btn || !form) return;
        
        var countField = form.querySelector('input[name="pr_customizations_count"]');
        var count = countField ? parseInt(countField.value) : 0;
        
        if (count === 0) {
            display.style.display = 'none';
            display.innerHTML = '';
            return;
        }

        var productPrice = parseFloat(btn.getAttribute('data-product-price') || 0);
        var costPerCustomization = parseFloat(config.cost || 150);
        var total = productPrice + (costPerCustomization * count);
        
        var surfaceNames = {
            'tapa': 'Diseño para Tapa del Reloj',
            'caja': 'Diseño para la parte de afuera de la Caja',
            'tapa_interior': 'Foto por dentro de la Caja de Reloj'
        };

        var html = '<ul style="list-style:none; padding:0; margin: 10px 0;">';
        for (var i = 0; i < count; i++) {
            var surfaceField = form.querySelector('input[name="pr_surface_' + i + '"]');
            if (surfaceField) {
                var surfaceVal = surfaceField.value;
                var name = surfaceNames[surfaceVal] || surfaceVal;
                html += '<li style="margin-bottom: 5px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #ddd; padding-bottom: 5px; font-size: 14px;">' +
                        '<span>' + name + ': <strong>$' + costPerCustomization + ' MXN</strong></span>' +
                        '<button type="button" class="pr-delete-design" data-index="' + i + '" style="background:#e74c3c; color:white; border:none; border-radius:50%; width:20px; height:20px; cursor:pointer; font-weight:bold; line-height:1; display:flex; align-items:center; justify-content:center; padding:0;" title="Eliminar diseño">X</button>' +
                        '</li>';
            }
        }
        html += '</ul>';
        html += '<div style="font-size: 16px;">Total con personalización: <strong>$' + total.toLocaleString('es-MX') + ' MXN</strong></div>';
        
        display.innerHTML = html;
        display.style.display = 'block';

        display.querySelectorAll('.pr-delete-design').forEach(function(delBtn) {
            delBtn.addEventListener('click', function() {
                var idx = parseInt(this.getAttribute('data-index'));
                
                var fieldsToRemove = ['pr_design_id_', 'pr_surface_', 'pr_nonce_', 'pr_preview_'];
                fieldsToRemove.forEach(function(prefix) {
                    var el = form.querySelector('input[name="' + prefix + idx + '"]');
                    if (el) el.remove();
                });
                
                var newIndex = 0;
                for (var j = 0; j < count; j++) {
                    if (j === idx) continue;
                    fieldsToRemove.forEach(function(prefix) {
                        var el = form.querySelector('input[name="' + prefix + j + '"]');
                        if (el) el.name = prefix + newIndex;
                    });
                    newIndex++;
                }
                
                countField.value = newIndex;
                updateTotalPriceDisplay();
                renderPreviewsOnPage();
            });
        });
    }
})();
