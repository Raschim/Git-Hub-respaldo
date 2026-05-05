<?php
/**
 * Central orchestrator — registers all hooks and filters.
 *
 * @package PersonalizadorRelojes
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

class PR_Loader {

    /**
     * Run the plugin: load dependencies and register hooks.
     */
    public function run() {
        $this->load_dependencies();
        $this->set_locale();
        $this->define_admin_hooks();
        $this->define_public_hooks();
        $this->define_woocommerce_hooks();
        $this->define_ajax_hooks();
    }

    /**
     * Load required class files.
     */
    private function load_dependencies() {
        require_once PR_PLUGIN_DIR . 'includes/class-pr-woocommerce.php';
        require_once PR_PLUGIN_DIR . 'includes/class-pr-ajax.php';

        if ( is_admin() ) {
            require_once PR_PLUGIN_DIR . 'admin/class-pr-admin.php';
        }

        require_once PR_PLUGIN_DIR . 'public/class-pr-public.php';
    }

    /**
     * Load the text domain for translations.
     */
    private function set_locale() {
        add_action( 'init', function () {
            load_plugin_textdomain(
                'personalizador-relojes',
                false,
                dirname( PR_PLUGIN_BASENAME ) . '/languages'
            );
        } );
    }

    /**
     * Register admin-side hooks.
     */
    private function define_admin_hooks() {
        if ( ! is_admin() ) {
            return;
        }

        $admin = new PR_Admin();
        add_action( 'admin_menu',            [ $admin, 'add_menu_page' ] );
        add_action( 'admin_init',            [ $admin, 'register_settings' ] );
        add_action( 'admin_enqueue_scripts', [ $admin, 'enqueue_assets' ] );
    }

    /**
     * Register public-side hooks.
     */
    private function define_public_hooks() {
        $public = new PR_Public();
        add_action( 'wp_enqueue_scripts', [ $public, 'enqueue_assets' ] );
        add_action( 'wp_footer',          [ $public, 'render_modal_placeholder' ] );
    }

    /**
     * Register WooCommerce integration hooks.
     */
    private function define_woocommerce_hooks() {
        $woo = new PR_WooCommerce();

        // Button on product page.
        add_action( 'woocommerce_after_add_to_cart_button', [ $woo, 'render_customize_button' ] );

        // Save customization data when added to cart.
        add_filter( 'woocommerce_add_cart_item_data',  [ $woo, 'add_cart_item_data' ], 10, 2 );
        add_filter( 'woocommerce_get_item_data',       [ $woo, 'display_cart_item_data' ], 10, 2 );

        // Fee for customization.
        add_action( 'woocommerce_cart_calculate_fees',  [ $woo, 'add_customization_fee' ] );

        // Save meta to order.
        add_action( 'woocommerce_checkout_create_order_line_item', [ $woo, 'save_order_item_meta' ], 10, 4 );

        // Attach PNG to admin email.
        add_filter( 'woocommerce_email_attachments', [ $woo, 'attach_design_to_email' ], 10, 4 );
    }

    /**
     * Register AJAX handlers.
     */
    private function define_ajax_hooks() {
        $ajax = new PR_Ajax();

        // Logged-in and guest users can save designs (guest for checkout).
        add_action( 'wp_ajax_pr_save_design',        [ $ajax, 'save_design' ] );
        add_action( 'wp_ajax_nopriv_pr_save_design',  [ $ajax, 'save_design' ] );

        add_action( 'wp_ajax_pr_upload_photo',        [ $ajax, 'upload_photo' ] );
        add_action( 'wp_ajax_nopriv_pr_upload_photo',  [ $ajax, 'upload_photo' ] );

        add_action( 'wp_ajax_pr_get_stickers',        [ $ajax, 'get_stickers' ] );
        add_action( 'wp_ajax_nopriv_pr_get_stickers',  [ $ajax, 'get_stickers' ] );
    }
}
