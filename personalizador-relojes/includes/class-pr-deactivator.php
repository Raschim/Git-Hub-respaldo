<?php
/**
 * Plugin deactivation tasks.
 *
 * @package PersonalizadorRelojes
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

class PR_Deactivator {

    /**
     * Run on plugin deactivation.
     */
    public static function deactivate() {
        flush_rewrite_rules();
    }
}
