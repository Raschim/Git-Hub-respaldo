<?php
/**
 * Plugin activation tasks.
 *
 * @package PersonalizadorRelojes
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

class PR_Activator {

    /**
     * Run on plugin activation.
     */
    public static function activate() {
        // Create default settings.
        if ( false === get_option( 'pr_settings' ) ) {
            $defaults = [
                'cost'                  => 150,
                'currency_note'         => 'MXN',
                'max_characters'        => 50,
                'sticker_block_threshold' => 20,
                'admin_email'           => get_option( 'admin_email' ),
                'enabled_categories'    => [],
            ];
            add_option( 'pr_settings', $defaults );
        }

        // Create uploads directory.
        $upload_dir  = wp_upload_dir();
        $designs_dir = $upload_dir['basedir'] . '/pr-designs';

        if ( ! file_exists( $designs_dir ) ) {
            wp_mkdir_p( $designs_dir );
            // Protect with .htaccess and index.
            file_put_contents( $designs_dir . '/.htaccess', "Options -Indexes\n" );
            file_put_contents( $designs_dir . '/index.php', "<?php\n// Silence is golden.\n" );
        }

        // Flush rewrite rules.
        flush_rewrite_rules();
    }
}
