<?php
/**
 * Public-facing functionality: conditional asset enqueue and modal placeholder.
 *
 * @package PersonalizadorRelojes
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

class PR_Public {

    /**
     * Enqueue ONLY the lightweight button CSS + launcher JS on product pages.
     */
    public function enqueue_assets() {
        // Only load on single product pages.
        if ( ! function_exists( 'is_product' ) || ! is_product() ) {
            return;
        }

        $woo = new PR_WooCommerce();
        if ( ! $woo->is_customization_enabled_for_product( get_the_ID() ) ) {
            return;
        }

        // Button CSS (~1KB) — always loaded on product page.
        wp_enqueue_style(
            'pr-button',
            PR_PLUGIN_URL . 'public/css/pr-button.css',
            [],
            PR_VERSION
        );

        // Launcher JS (~2KB) — handles the "Personalizar" click.
        wp_enqueue_script(
            'pr-launcher',
            PR_PLUGIN_URL . 'public/js/pr-launcher.js',
            [],
            PR_VERSION,
            true // In footer.
        );

        // Pass data to the launcher.
        $settings = wp_parse_args( get_option( 'pr_settings', [] ), [
            'cost'                    => 150,
            'max_characters'          => 50,
            'sticker_block_threshold' => 20,
        ] );

        wp_localize_script( 'pr-launcher', 'prConfig', [
            'ajaxUrl'       => admin_url( 'admin-ajax.php' ),
            'nonce'         => wp_create_nonce( 'pr_editor_nonce' ),
            'pluginUrl'     => PR_PLUGIN_URL,
            'fabricCdnUrl'  => 'https://cdnjs.cloudflare.com/ajax/libs/fabric.js/5.3.1/fabric.min.js',
            'maxChars'      => intval( $settings['max_characters'] ),
            'stickerBlock'  => intval( $settings['sticker_block_threshold'] ),
            'cost'          => floatval( $settings['cost'] ),
            'stickers'      => $this->build_sticker_catalog(),
            'i18n'          => [
                'loading'         => __( 'Cargando editor...', 'personalizador-relojes' ),
                'saving'          => __( 'Guardando diseño...', 'personalizador-relojes' ),
                'saved'           => __( '¡Diseño guardado!', 'personalizador-relojes' ),
                'error'           => __( 'Error al guardar.', 'personalizador-relojes' ),
                'maxChars'        => __( 'Máximo de caracteres alcanzado.', 'personalizador-relojes' ),
                'stickersBlocked' => __( 'Stickers no disponibles con más de 20 caracteres de texto.', 'personalizador-relojes' ),
            ],
        ] );
    }

    /**
     * Devuelve el catalogo de stickers con imagenes como data URIs base64.
     * PHP lee los archivos del disco y los convierte, garantizando que
     * la codificacion sea correcta al pasar por json_encode.
     */
    private function build_sticker_catalog() {
        $stickers_dir = PR_PLUGIN_DIR . 'assets/stickers/';

        // Estructura conocida de stickers (hardcoded para maxima fiabilidad)
        $known = [
            'amor' => [
                'label' => 'Amor',
                'files' => [
                    'amor_corazon1.png', 'amor_corazon2.png', 'amor_corazon3.png',
                    'amor_corazon4.png', 'amor_corazon5.png', 'amor_infinito.png',
                    'amor_llave.png',    'amor_manos.png',
                ],
            ],
            'papa' => [
                'label' => 'Papa',
                'files' => [
                    'papa_corona.png', 'papa_corbata.png', 'papa_trofeo.png',
                ],
            ],
            'mama' => [
                'label' => 'Mama',
                'files' => [
                    'mama_rosa.png', 'mama_super.png', 'mama_mariposa.png',
                ],
            ],
        ];

        $catalog = [];

        foreach ( $known as $cat_slug => $cat_info ) {
            $items = [];
            foreach ( $cat_info['files'] as $filename ) {
                $filepath = $stickers_dir . $cat_slug . '/' . $filename;
                if ( ! file_exists( $filepath ) ) continue;

                $data = @file_get_contents( $filepath );
                if ( $data === false ) continue;

                $b64  = base64_encode( $data );
                $mime = 'image/png';
                $name = ucwords( str_replace( '_', ' ', pathinfo( $filename, PATHINFO_FILENAME ) ) );

                $items[] = [
                    'name' => $name,
                    'src'  => 'data:' . $mime . ';base64,' . $b64,
                ];
            }

            if ( ! empty( $items ) ) {
                $catalog[] = [
                    'slug'     => $cat_slug,
                    'label'    => $cat_info['label'],
                    'stickers' => $items,
                ];
            }
        }

        return $catalog;
    }


    /**
     * Render the empty modal container in the footer (hidden by default).
     * The editor markup is loaded dynamically by the launcher.
     */
    public function render_modal_placeholder() {
        if ( ! function_exists( 'is_product' ) || ! is_product() ) {
            return;
        }

        $woo = new PR_WooCommerce();
        if ( ! $woo->is_customization_enabled_for_product( get_the_ID() ) ) {
            return;
        }

        echo '<div id="pr-modal-root" class="pr-modal-root" style="display:none;" aria-hidden="true"></div>';
    }
}
