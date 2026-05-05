<?php
/**
 * Admin settings page for Personalizador de Relojes.
 *
 * @package PersonalizadorRelojes
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

class PR_Admin {

    /**
     * Add submenu page under WooCommerce.
     */
    public function add_menu_page() {
        add_submenu_page(
            'woocommerce',
            __( 'Personalizador de Relojes', 'personalizador-relojes' ),
            __( 'Personalizador', 'personalizador-relojes' ),
            'manage_woocommerce',
            'pr-settings',
            [ $this, 'render_settings_page' ]
        );
    }

    /**
     * Register settings fields.
     */
    public function register_settings() {
        register_setting( 'pr_settings_group', 'pr_settings', [ $this, 'sanitize_settings' ] );

        add_settings_section(
            'pr_general',
            __( 'Configuración General', 'personalizador-relojes' ),
            function () {
                echo '<p>' . esc_html__( 'Configura los parámetros del personalizador de relojes.', 'personalizador-relojes' ) . '</p>';
            },
            'pr-settings'
        );

        $this->add_field( 'cost', __( 'Costo de personalización (MXN)', 'personalizador-relojes' ), 'number' );
        $this->add_field( 'max_characters', __( 'Máximo de caracteres', 'personalizador-relojes' ), 'number' );
        $this->add_field( 'sticker_block_threshold', __( 'Umbral para bloquear stickers', 'personalizador-relojes' ), 'number' );
        $this->add_field( 'admin_email', __( 'Email para recibir diseños', 'personalizador-relojes' ), 'email' );
        
        // Filtros
        $this->add_field( 'enabled_products', __( 'IDs de Productos permitidos (separados por coma)', 'personalizador-relojes' ), 'text' );
        $this->add_field( 'enabled_categories', __( 'IDs o Slugs de Categorías permitidas (separados por coma)', 'personalizador-relojes' ), 'text' );
    }

    /**
     * Helper to add a settings field.
     */
    private function add_field( $id, $label, $type ) {
        add_settings_field(
            'pr_' . $id,
            $label,
            function () use ( $id, $type ) {
                $settings = get_option( 'pr_settings', [] );
                $value    = isset( $settings[ $id ] ) ? $settings[ $id ] : '';
                printf(
                    '<input type="%s" name="pr_settings[%s]" value="%s" class="regular-text">',
                    esc_attr( $type ),
                    esc_attr( $id ),
                    esc_attr( $value )
                );
            },
            'pr-settings',
            'pr_general'
        );
    }

    /**
     * Sanitize settings before saving.
     *
     * @param array $input Raw settings input.
     * @return array Sanitized settings.
     */
    public function sanitize_settings( $input ) {
        $sanitized = [];

        $sanitized['cost']                    = isset( $input['cost'] ) ? absint( $input['cost'] ) : 150;
        $sanitized['max_characters']          = isset( $input['max_characters'] ) ? absint( $input['max_characters'] ) : 50;
        $sanitized['sticker_block_threshold'] = isset( $input['sticker_block_threshold'] ) ? absint( $input['sticker_block_threshold'] ) : 20;
        $sanitized['admin_email']             = isset( $input['admin_email'] ) ? sanitize_email( $input['admin_email'] ) : get_option( 'admin_email' );
        
        $sanitized['enabled_products']        = isset( $input['enabled_products'] ) ? sanitize_text_field( $input['enabled_products'] ) : '';
        $sanitized['enabled_categories']      = isset( $input['enabled_categories'] ) ? sanitize_text_field( $input['enabled_categories'] ) : '';

        return $sanitized;
    }

    /**
     * Render the settings page.
     */
    public function render_settings_page() {
        include PR_PLUGIN_DIR . 'admin/views/settings-page.php';
    }

    /**
     * Enqueue admin assets.
     *
     * @param string $hook Current admin page hook.
     */
    public function enqueue_assets( $hook ) {
        if ( 'woocommerce_page_pr-settings' !== $hook ) {
            return;
        }

        wp_enqueue_style(
            'pr-admin',
            PR_PLUGIN_URL . 'admin/css/pr-admin.css',
            [],
            PR_VERSION
        );

        wp_enqueue_script(
            'pr-admin',
            PR_PLUGIN_URL . 'admin/js/pr-admin.js',
            [],
            PR_VERSION,
            true
        );
    }
}
