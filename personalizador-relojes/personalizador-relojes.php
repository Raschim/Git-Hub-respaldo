<?php
/**
 * Plugin Name:       Personalizador de Relojes
 * Plugin URI:        https://antigravity.com/personalizador-relojes
 * Description:       Editor visual para personalizar tapas y cajas de relojes con texto, stickers, dibujo y fotos. Integrado con WooCommerce.
 * Version:           1.0.0
 * Author:            Anti Gravity
 * Author URI:        https://antigravity.com
 * License:           GPL-2.0+
 * License URI:       http://www.gnu.org/licenses/gpl-2.0.txt
 * Text Domain:       personalizador-relojes
 * Domain Path:       /languages
 * Requires at least: 5.8
 * Requires PHP:      7.4
 * WC requires at least: 6.0
 * WC tested up to:   8.5
 */

// Abort if called directly.
if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

/*--------------------------------------------------------------------------
 * Constants
 *------------------------------------------------------------------------*/
define( 'PR_VERSION',    '1.0.2' );
define( 'PR_PLUGIN_DIR', plugin_dir_path( __FILE__ ) );
define( 'PR_PLUGIN_URL', plugin_dir_url( __FILE__ ) );
define( 'PR_PLUGIN_BASENAME', plugin_basename( __FILE__ ) );

/*--------------------------------------------------------------------------
 * WooCommerce dependency check
 *------------------------------------------------------------------------*/
function pr_check_woocommerce() {
    if ( ! class_exists( 'WooCommerce' ) ) {
        add_action( 'admin_notices', function () {
            echo '<div class="notice notice-error"><p>';
            echo esc_html__( 'Personalizador de Relojes requiere WooCommerce activo para funcionar.', 'personalizador-relojes' );
            echo '</p></div>';
        } );
        return false;
    }
    return true;
}

/*--------------------------------------------------------------------------
 * Activation / Deactivation
 *------------------------------------------------------------------------*/
function pr_activate() {
    require_once PR_PLUGIN_DIR . 'includes/class-pr-activator.php';
    PR_Activator::activate();
}
register_activation_hook( __FILE__, 'pr_activate' );

function pr_deactivate() {
    require_once PR_PLUGIN_DIR . 'includes/class-pr-deactivator.php';
    PR_Deactivator::deactivate();
}
register_deactivation_hook( __FILE__, 'pr_deactivate' );

/*--------------------------------------------------------------------------
 * Bootstrap
 *------------------------------------------------------------------------*/
function pr_init() {
    if ( ! pr_check_woocommerce() ) {
        return;
    }

    require_once PR_PLUGIN_DIR . 'includes/class-pr-loader.php';

    $loader = new PR_Loader();
    $loader->run();
}
add_action( 'plugins_loaded', 'pr_init' );

/*--------------------------------------------------------------------------
 * Declare HPOS compatibility (WooCommerce High-Performance Order Storage)
 *------------------------------------------------------------------------*/
add_action( 'before_woocommerce_init', function () {
    if ( class_exists( '\Automattic\WooCommerce\Utilities\FeaturesUtil' ) ) {
        \Automattic\WooCommerce\Utilities\FeaturesUtil::declare_compatibility( 'custom_order_tables', __FILE__, true );
    }
} );
