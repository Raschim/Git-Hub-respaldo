<?php
/**
 * Fired when the plugin is uninstalled.
 *
 * Cleans up options and uploaded design files.
 *
 * @package PersonalizadorRelojes
 */

if ( ! defined( 'WP_UNINSTALL_PLUGIN' ) ) {
    exit;
}

// Remove plugin options.
delete_option( 'pr_settings' );

// Optionally remove uploaded designs.
$upload_dir = wp_upload_dir();
$designs_dir = $upload_dir['basedir'] . '/pr-designs';

if ( is_dir( $designs_dir ) ) {
    // Recursive delete.
    $it    = new RecursiveDirectoryIterator( $designs_dir, RecursiveDirectoryIterator::SKIP_DOTS );
    $files = new RecursiveIteratorIterator( $it, RecursiveIteratorIterator::CHILD_FIRST );
    foreach ( $files as $file ) {
        if ( $file->isDir() ) {
            rmdir( $file->getRealPath() );
        } else {
            unlink( $file->getRealPath() );
        }
    }
    rmdir( $designs_dir );
}
