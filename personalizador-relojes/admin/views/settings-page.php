<?php
/**
 * Admin settings page template.
 *
 * @package PersonalizadorRelojes
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}
?>
<div class="wrap pr-admin-wrap">
    <h1 class="pr-admin-title">
        <span class="dashicons dashicons-clock" style="font-size:28px;margin-right:8px;"></span>
        <?php esc_html_e( 'Personalizador de Relojes', 'personalizador-relojes' ); ?>
    </h1>

    <p class="pr-admin-desc">
        <?php esc_html_e( 'Configura el costo, límites y opciones del personalizador.', 'personalizador-relojes' ); ?>
    </p>

    <form method="post" action="options.php">
        <?php
        settings_fields( 'pr_settings_group' );
        do_settings_sections( 'pr-settings' );
        submit_button( __( 'Guardar cambios', 'personalizador-relojes' ) );
        ?>
    </form>

    <hr>

    <h2><?php esc_html_e( 'Estado del Plugin', 'personalizador-relojes' ); ?></h2>
    <table class="widefat fixed striped" style="max-width:600px;">
        <tbody>
            <tr>
                <td><strong><?php esc_html_e( 'Versión', 'personalizador-relojes' ); ?></strong></td>
                <td><?php echo esc_html( PR_VERSION ); ?></td>
            </tr>
            <tr>
                <td><strong><?php esc_html_e( 'Directorio de diseños', 'personalizador-relojes' ); ?></strong></td>
                <?php
                $upload_dir  = wp_upload_dir();
                $designs_dir = $upload_dir['basedir'] . '/pr-designs';
                $exists      = is_dir( $designs_dir );
                ?>
                <td>
                    <code><?php echo esc_html( $designs_dir ); ?></code>
                    <?php if ( $exists ) : ?>
                        <span style="color:green;">✔</span>
                    <?php else : ?>
                        <span style="color:red;">✘ No existe</span>
                    <?php endif; ?>
                </td>
            </tr>
            <tr>
                <td><strong><?php esc_html_e( 'Diseños guardados', 'personalizador-relojes' ); ?></strong></td>
                <td>
                    <?php
                    if ( $exists ) {
                        $files = glob( $designs_dir . '/*.png' );
                        echo esc_html( count( $files ) );
                    } else {
                        echo '0';
                    }
                    ?>
                </td>
            </tr>
            <tr>
                <td><strong><?php esc_html_e( 'GD Library', 'personalizador-relojes' ); ?></strong></td>
                <td>
                    <?php echo function_exists( 'imagecreatefrompng' ) ? '<span style="color:green;">✔ Disponible</span>' : '<span style="color:red;">✘ No disponible</span>'; ?>
                </td>
            </tr>
            <tr>
                <td><strong><?php esc_html_e( 'Stickers instalados', 'personalizador-relojes' ); ?></strong></td>
                <td>
                    <?php
                    $stickers_dir = PR_PLUGIN_DIR . 'assets/stickers/';
                    if ( is_dir( $stickers_dir ) ) {
                        $cats = array_filter( scandir( $stickers_dir ), function ( $d ) use ( $stickers_dir ) {
                            return is_dir( $stickers_dir . $d ) && $d !== '.' && $d !== '..';
                        } );
                        $total = 0;
                        foreach ( $cats as $cat ) {
                            $total += count( glob( $stickers_dir . $cat . '/*.svg' ) );
                        }
                        echo esc_html( count( $cats ) . ' categorías, ' . $total . ' stickers' );
                    } else {
                        echo '0';
                    }
                    ?>
                </td>
            </tr>
        </tbody>
    </table>
</div>
