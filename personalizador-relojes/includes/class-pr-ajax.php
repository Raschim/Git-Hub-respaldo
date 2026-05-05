<?php
/**
 * AJAX handlers for saving designs, uploading photos, and serving stickers.
 *
 * @package PersonalizadorRelojes
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

class PR_Ajax {

    /*--------------------------------------------------------------------------
     * 1. Save Design PNG
     *------------------------------------------------------------------------*/

    /**
     * Receive base64 PNG from the editor, decode and save to uploads.
     * Returns the design ID for cart integration.
     */
    public function save_design() {
        // Verify nonce.
        check_ajax_referer( 'pr_editor_nonce', 'nonce' );

        $base64 = isset( $_POST['design_data'] ) ? $_POST['design_data'] : '';
        $surface = isset( $_POST['surface'] ) ? sanitize_text_field( wp_unslash( $_POST['surface'] ) ) : 'tapa';

        if ( empty( $base64 ) ) {
            wp_send_json_error( [ 'message' => __( 'No se recibió el diseño.', 'personalizador-relojes' ) ] );
        }

        // Strip data URI prefix if present.
        if ( strpos( $base64, 'data:image/png;base64,' ) === 0 ) {
            $base64 = substr( $base64, strlen( 'data:image/png;base64,' ) );
        }

        $image_data = base64_decode( $base64 );
        if ( false === $image_data ) {
            wp_send_json_error( [ 'message' => __( 'Error al decodificar la imagen.', 'personalizador-relojes' ) ] );
        }

        // Generate unique design ID.
        $design_id = 'pr_' . wp_generate_uuid4();

        // Save to uploads.
        $upload_dir  = wp_upload_dir();
        $designs_dir = $upload_dir['basedir'] . '/pr-designs/';

        if ( ! file_exists( $designs_dir ) ) {
            wp_mkdir_p( $designs_dir );
        }

        $file_path = $designs_dir . $design_id . '.png';
        $saved     = file_put_contents( $file_path, $image_data );

        if ( false === $saved ) {
            wp_send_json_error( [ 'message' => __( 'Error al guardar el archivo.', 'personalizador-relojes' ) ] );
        }

        // Inject 300 DPI pHYs chunk if GD is available.
        $this->set_png_dpi( $file_path, 300 );

        // Guardar foto original a color si viene incluida (para email al admin)
        $original_urls = [];
        if ( ! empty( $_POST['original_photo'] ) ) {
            $orig_b64 = $_POST['original_photo'];
            if ( strpos( $orig_b64, 'data:image/png;base64,' ) === 0 ) {
                $orig_b64 = substr( $orig_b64, strlen( 'data:image/png;base64,' ) );
            }
            $orig_data = base64_decode( $orig_b64 );
            if ( $orig_data ) {
                // Guardar como PNG
                $orig_png_path = $designs_dir . $design_id . '_original.png';
                file_put_contents( $orig_png_path, $orig_data );

                // Guardar también como JPG
                $orig_img = imagecreatefromstring( $orig_data );
                if ( $orig_img ) {
                    $orig_jpg_path = $designs_dir . $design_id . '_original.jpg';
                    imagejpeg( $orig_img, $orig_jpg_path, 95 );
                    imagedestroy( $orig_img );
                    $original_urls['jpg'] = $upload_dir['baseurl'] . '/pr-designs/' . $design_id . '_original.jpg';
                }
                $original_urls['png'] = $upload_dir['baseurl'] . '/pr-designs/' . $design_id . '_original.png';
            }
        }

        wp_send_json_success( [
            'design_id'     => $design_id,
            'surface'       => $surface,
            'file_url'      => $upload_dir['baseurl'] . '/pr-designs/' . $design_id . '.png',
            'original_urls' => $original_urls,
            'nonce'         => wp_create_nonce( 'pr_add_to_cart' ),
        ] );
    }

    /**
     * Set PNG DPI metadata using GD library.
     *
     * @param string $file_path Absolute path to PNG file.
     * @param int    $dpi       Desired DPI (e.g. 300).
     */
    private function set_png_dpi( $file_path, $dpi ) {
        // The pHYs chunk sets pixels per meter. 300 DPI ≈ 11811 ppm.
        $ppm = intval( $dpi / 0.0254 );

        $data = file_get_contents( $file_path );
        if ( false === $data ) {
            return;
        }

        // Build pHYs chunk.
        $phys_data  = pack( 'N', $ppm );   // X pixels per unit.
        $phys_data .= pack( 'N', $ppm );   // Y pixels per unit.
        $phys_data .= pack( 'C', 1 );      // Unit: meter.

        $phys_chunk  = 'pHYs' . $phys_data;
        $phys_crc    = pack( 'N', crc32( $phys_chunk ) );
        $phys_length = pack( 'N', strlen( $phys_data ) );
        $phys_full   = $phys_length . $phys_chunk . $phys_crc;

        // Insert pHYs right after IHDR (the first 8 bytes are the PNG signature,
        // then the IHDR chunk is 4(len) + 4(type) + 13(data) + 4(crc) = 25 bytes).
        $insert_pos = 8 + 25;

        // Check if pHYs already exists; if so, skip.
        if ( strpos( $data, 'pHYs' ) !== false ) {
            return;
        }

        $new_data = substr( $data, 0, $insert_pos ) . $phys_full . substr( $data, $insert_pos );
        file_put_contents( $file_path, $new_data );
    }

    /*--------------------------------------------------------------------------
     * 2. Upload Photo (Box Interior — B&W)
     *------------------------------------------------------------------------*/

    /**
     * Handle photo upload and convert to black & white.
     */
    public function upload_photo() {
        check_ajax_referer( 'pr_editor_nonce', 'nonce' );

        if ( empty( $_FILES['photo'] ) ) {
            wp_send_json_error( [ 'message' => __( 'No se recibió ninguna foto.', 'personalizador-relojes' ) ] );
        }

        $file = $_FILES['photo'];

        // Validate file type.
        $allowed_types = [ 'image/jpeg', 'image/png', 'image/webp' ];
        $file_type     = wp_check_filetype( $file['name'] );

        if ( ! in_array( $file['type'], $allowed_types, true ) ) {
            wp_send_json_error( [ 'message' => __( 'Formato de imagen no permitido. Usa JPG, PNG o WebP.', 'personalizador-relojes' ) ] );
        }

        // Validate file size (max 5MB).
        if ( $file['size'] > 5 * 1024 * 1024 ) {
            wp_send_json_error( [ 'message' => __( 'La imagen es demasiado grande. Máximo 5 MB.', 'personalizador-relojes' ) ] );
        }

        // Load image with GD.
        $source = null;
        switch ( $file['type'] ) {
            case 'image/jpeg':
                $source = imagecreatefromjpeg( $file['tmp_name'] );
                break;
            case 'image/png':
                $source = imagecreatefrompng( $file['tmp_name'] );
                break;
            case 'image/webp':
                $source = imagecreatefromwebp( $file['tmp_name'] );
                break;
        }

        if ( ! $source ) {
            wp_send_json_error( [ 'message' => __( 'Error al procesar la imagen.', 'personalizador-relojes' ) ] );
        }

        // Convert to grayscale.
        imagefilter( $source, IMG_FILTER_GRAYSCALE );

        // Save as PNG.
        $upload_dir = wp_upload_dir();
        $temp_dir   = $upload_dir['basedir'] . '/pr-designs/temp/';
        if ( ! file_exists( $temp_dir ) ) {
            wp_mkdir_p( $temp_dir );
        }

        $filename  = 'photo_' . wp_generate_uuid4() . '.png';
        $file_path = $temp_dir . $filename;

        imagepng( $source, $file_path );
        imagedestroy( $source );

        wp_send_json_success( [
            'url' => $upload_dir['baseurl'] . '/pr-designs/temp/' . $filename,
        ] );
    }

    /*--------------------------------------------------------------------------
     * 3. Get Stickers by Category
     *------------------------------------------------------------------------*/

    /**
     * Return sticker SVGs organized by category.
     */
    public function get_stickers() {
        // Verificar nonce de forma no-fatal (los stickers son solo lectura)
        $nonce = isset( $_REQUEST['nonce'] ) ? sanitize_text_field( wp_unslash( $_REQUEST['nonce'] ) ) : '';
        if ( ! empty( $nonce ) ) {
            wp_verify_nonce( $nonce, 'pr_editor_nonce' );
        }

        $category    = isset( $_GET['category'] ) ? sanitize_text_field( wp_unslash( $_GET['category'] ) ) : '';
        $stickers_dir = PR_PLUGIN_DIR . 'assets/stickers/';
        $stickers_url = PR_PLUGIN_URL . 'assets/stickers/';

        $result = [];

        if ( ! is_dir( $stickers_dir ) ) {
            wp_send_json_success( [ 'categories' => [] ] );
        }

        $categories = array_filter( scandir( $stickers_dir ), function ( $item ) use ( $stickers_dir ) {
            return is_dir( $stickers_dir . $item ) && $item !== '.' && $item !== '..';
        } );

        foreach ( $categories as $cat ) {
            // If a specific category is requested, only return that one.
            if ( ! empty( $category ) && $cat !== $category ) {
                continue;
            }

            $cat_dir   = $stickers_dir . $cat . '/';
            $cat_files = glob( $cat_dir . '*.png' );
            $items     = [];

            if ( $cat_files ) {
                foreach ( $cat_files as $svg_file ) {
                    $basename = basename( $svg_file );
                    $items[] = [
                        'name' => pathinfo( $basename, PATHINFO_FILENAME ),
                        'url'  => $stickers_url . $cat . '/' . $basename,
                    ];
                }
            }

            $result[] = [
                'slug'     => $cat,
                'label'    => ucwords( str_replace( '-', ' ', $cat ) ),
                'stickers' => $items,
            ];
        }

        wp_send_json_success( [ 'categories' => $result ] );
    }
}
