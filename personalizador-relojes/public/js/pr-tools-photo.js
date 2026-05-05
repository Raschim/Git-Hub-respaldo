/**
 * Personalizador de Relojes — Photo Tool
 *
 * Sube foto para tapa interior de la caja.
 * Convierte a B/N con Canvas API local (sin servidor).
 * La foto queda en el lienzo Fabric.js para que el usuario la arrastre y enfoque.
 */
(function () {
    'use strict';

    var photoObj = null;

    function buildPanel() {
        var panel = document.getElementById('pr-panel-photo');
        if (!panel) return;

        // Limpiar completamente para evitar duplicados en re-init
        panel.innerHTML = '';

        // Crear el file input PRIMERO y agregarlo al DOM
        var fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.id = 'pr-photo-input';
        fileInput.accept = 'image/jpeg,image/png,image/webp';
        fileInput.style.cssText = 'position:absolute; opacity:0; width:1px; height:1px; overflow:hidden;';
        panel.appendChild(fileInput);

        // Zona de carga (botón grande)
        var uploadZone = document.createElement('div');
        uploadZone.id = 'pr-photo-upload-zone';
        uploadZone.className = 'pr-photo-upload';
        uploadZone.innerHTML =
            '<div class="pr-photo-upload__icon">📷</div>'
            + '<div class="pr-photo-upload__text"><strong>Toca aquí para subir tu foto</strong></div>'
            + '<div class="pr-photo-upload__hint">JPG, PNG o WebP · Máx 10 MB<br>Se convierte automáticamente a <strong>Blanco y Negro</strong></div>';
        panel.appendChild(uploadZone);

        // Zona de acciones (aparece cuando ya hay foto)
        var actionsZone = document.createElement('div');
        actionsZone.id = 'pr-photo-actions-zone';
        actionsZone.style.display = 'none';
        actionsZone.innerHTML =
            '<div style="background:rgba(34,197,94,0.1); border:1px solid rgba(34,197,94,0.3); border-radius:12px; padding:16px; margin-bottom:16px; text-align:center;">'
            + '<div style="font-size:24px; margin-bottom:8px;">✅</div>'
            + '<div style="color:#4ade80; font-weight:600; font-size:14px;">Foto cargada en el diseño</div>'
            + '<div style="color:#94a3b8; font-size:12px; margin-top:6px;">Arrastra y redimensiona la foto en el cuadro de la izquierda para ajustar el enfoque</div>'
            + '</div>'
            + '<button class="pr-btn pr-btn--secondary" id="pr-photo-change" style="width:100%; margin-bottom:8px;">🔄 Cambiar foto</button>'
            + '<button class="pr-btn pr-btn--danger" id="pr-photo-remove" style="width:100%;">🗑 Quitar foto</button>';
        panel.appendChild(actionsZone);
    }

    function bindEvents() {
        var canvas = window.PREditor.canvas;
        if (!canvas) return;

        var fileInput   = document.getElementById('pr-photo-input');
        var uploadZone  = document.getElementById('pr-photo-upload-zone');
        var actionsZone = document.getElementById('pr-photo-actions-zone');
        var changeBtn   = document.getElementById('pr-photo-change');
        var removeBtn   = document.getElementById('pr-photo-remove');

        if (!fileInput || !uploadZone) return;

        // === CLIC en la zona de carga === 
        // Usamos un click handler directo que es confiable en todos los navegadores
        uploadZone.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            fileInput.click();
        });

        // === CAMBIAR foto ===
        if (changeBtn) {
            changeBtn.addEventListener('click', function (e) {
                e.preventDefault();
                fileInput.value = ''; // Resetear para poder elegir la misma imagen
                fileInput.click();
            });
        }

        // === QUITAR foto ===
        if (removeBtn) {
            removeBtn.addEventListener('click', function () {
                if (photoObj && canvas.contains(photoObj)) {
                    canvas.remove(photoObj);
                    canvas.requestRenderAll();
                }
                photoObj = null;
                actionsZone.style.display = 'none';
                uploadZone.style.display = '';
                fileInput.value = '';
            });
        }

        // === Archivo seleccionado ===
        fileInput.addEventListener('change', function () {
            var file = fileInput.files && fileInput.files[0];
            if (!file) return;
            
            if (file.size > 10 * 1024 * 1024) {
                alert('La imagen es demasiado grande. Máximo 10 MB.');
                return;
            }

            // Mostrar estado de carga
            uploadZone.innerHTML = '<div style="padding:30px; text-align:center; color:#f59e0b; font-size:16px;">⏳ Procesando foto...</div>';

            var reader = new FileReader();
            reader.onload = function (evt) {
                var img = new Image();
                img.onload = function () {
                    // Canvas temporal para conversión B/N
                    var tmpCvs = document.createElement('canvas');
                    tmpCvs.width = img.width;
                    tmpCvs.height = img.height;
                    var tmpCtx = tmpCvs.getContext('2d');
                    tmpCtx.drawImage(img, 0, 0);

                    // GUARDAR foto original a color ANTES de convertir a B/N
                    var originalColorUrl = tmpCvs.toDataURL('image/png');
                    if (window.PRExport && window.PRExport.setOriginalPhoto) {
                        window.PRExport.setOriginalPhoto(originalColorUrl);
                    }

                    // Convertir a Blanco y Negro (luminancia perceptual)
                    var imgData = tmpCtx.getImageData(0, 0, tmpCvs.width, tmpCvs.height);
                    var d = imgData.data;
                    for (var i = 0; i < d.length; i += 4) {
                        var luma = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
                        d[i] = d[i + 1] = d[i + 2] = luma;
                    }
                    tmpCtx.putImageData(imgData, 0, 0);

                    var bwDataUrl = tmpCvs.toDataURL('image/png');

                    // Agregar al canvas de Fabric.js
                    addPhotoToCanvas(bwDataUrl);

                    // Restaurar el botón de carga por si se reutiliza
                    uploadZone.innerHTML =
                        '<div class="pr-photo-upload__icon">📷</div>'
                        + '<div class="pr-photo-upload__text"><strong>Toca aquí para subir tu foto</strong></div>'
                        + '<div class="pr-photo-upload__hint">JPG, PNG o WebP · Máx 10 MB<br>Se convierte automáticamente a <strong>Blanco y Negro</strong></div>';

                    // Cambiar vista: ocultar zona de carga, mostrar acciones
                    uploadZone.style.display = 'none';
                    actionsZone.style.display = '';
                };
                img.onerror = function () {
                    alert('No se pudo leer la imagen. Intenta con otro archivo.');
                    uploadZone.innerHTML =
                        '<div class="pr-photo-upload__icon">📷</div>'
                        + '<div class="pr-photo-upload__text"><strong>Toca aquí para subir tu foto</strong></div>'
                        + '<div class="pr-photo-upload__hint">JPG, PNG o WebP · Máx 10 MB<br>Se convierte automáticamente a <strong>Blanco y Negro</strong></div>';
                };
                img.src = evt.target.result;
            };
            reader.readAsDataURL(file);
        });

        // === Drag and Drop ===
        uploadZone.addEventListener('dragover', function (e) {
            e.preventDefault();
            uploadZone.style.borderColor = '#f59e0b';
            uploadZone.style.background = 'rgba(245,158,11,0.08)';
        });
        uploadZone.addEventListener('dragleave', function () {
            uploadZone.style.borderColor = '';
            uploadZone.style.background = '';
        });
        uploadZone.addEventListener('drop', function (e) {
            e.preventDefault();
            uploadZone.style.borderColor = '';
            uploadZone.style.background = '';
            var file = e.dataTransfer.files[0];
            if (file && file.type.startsWith('image/')) {
                // Simulamos que el archivo fue seleccionado
                var dt = new DataTransfer();
                dt.items.add(file);
                fileInput.files = dt.files;
                fileInput.dispatchEvent(new Event('change'));
            }
        });

        function addPhotoToCanvas(dataUrl) {
            var CS = window.PREditor.CANVAS_SIZE;
            fabric.Image.fromURL(dataUrl, function (fImg) {
                // Escalar para que llene el canvas (formato 1:1)
                var scale = Math.max(CS / fImg.width, CS / fImg.height);
                fImg.set({
                    left: CS / 2,
                    top: CS / 2,
                    originX: 'center',
                    originY: 'center',
                    scaleX: scale,
                    scaleY: scale,
                    selectable: true,
                    hasControls: true,
                    hasBorders: true,
                    lockRotation: true, // Solo mover y escalar, no rotar
                    cornerColor: '#f59e0b',
                    borderColor: '#f59e0b',
                    transparentCorners: false,
                });

                // Quitar foto anterior si existe
                if (photoObj && canvas.contains(photoObj)) canvas.remove(photoObj);
                photoObj = fImg;
                canvas.add(fImg);
                canvas.setActiveObject(fImg); // Seleccionarla para que vea los controles
                canvas.requestRenderAll();
            });
        }
    }

    window.PRToolsPhoto = {
        init: function () {
            buildPanel();
            bindEvents();
        },
    };
})();
