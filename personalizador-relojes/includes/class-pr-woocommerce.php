<?php
/**
 * WooCommerce integration: button, fee, order meta, email attachment.
 *
 * @package PersonalizadorRelojes
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

class PR_WooCommerce {

    /**
     * Helper: get plugin settings with defaults.
     *
     * @return array
     */
    private function get_settings() {
        $defaults = [
            'cost'                    => 150,
            'max_characters'          => 50,
            'sticker_block_threshold' => 20,
            'admin_email'             => get_option( 'admin_email' ),
            'enabled_categories'      => '',
            'enabled_products'        => '',
        ];
        return wp_parse_args( get_option( 'pr_settings', [] ), $defaults );
    }

    /**
     * Comprueba si la personalización está habilitada para el producto.
     */
    public function is_customization_enabled_for_product( $product_id ) {
        $settings = $this->get_settings();
        $enabled_prods = trim( $settings['enabled_products'] );
        $enabled_cats  = trim( $settings['enabled_categories'] );

        // Si ambos están vacíos, está habilitado en todos
        if ( empty( $enabled_prods ) && empty( $enabled_cats ) ) {
            return true;
        }

        // Revisar por ID de producto
        if ( ! empty( $enabled_prods ) ) {
            $prods_array = array_map( 'trim', explode( ',', $enabled_prods ) );
            if ( in_array( (string) $product_id, $prods_array, true ) ) {
                return true;
            }
        }

        // Revisar por categoría
        if ( ! empty( $enabled_cats ) ) {
            $cats_array = array_map( 'trim', explode( ',', $enabled_cats ) );
            $product_cats = wp_get_post_terms( $product_id, 'product_cat', [ 'fields' => 'ids' ] );
            $product_cat_slugs = wp_get_post_terms( $product_id, 'product_cat', [ 'fields' => 'slugs' ] );
            
            foreach ( $cats_array as $cat ) {
                if ( is_numeric( $cat ) && in_array( (int) $cat, $product_cats, true ) ) {
                    return true;
                }
                if ( ! is_numeric( $cat ) && in_array( $cat, $product_cat_slugs, true ) ) {
                    return true;
                }
            }
        }

        return false;
    }

    /*--------------------------------------------------------------------------
     * 1. Customize Button on Product Page
     *------------------------------------------------------------------------*/

    /**
     * Render the "Personalizar" button after the Add to Cart button.
     */
    public function render_customize_button() {
        global $product;

        if ( ! $product || ! $this->is_customization_enabled_for_product( $product->get_id() ) ) {
            return;
        }

        $settings = $this->get_settings();
        $cost     = $settings['cost'];
        $product_price = wc_get_price_to_display( $product );

        printf(
            '<button type="button" id="pr-customize-btn" class="pr-customize-btn button alt" data-product-id="%d" data-cost="%s" data-product-price="%s">
                <span class="pr-btn-icon">&#9998;</span> %s
            </button>',
            esc_attr( $product->get_id() ),
            esc_attr( $cost ),
            esc_attr( $product_price ),
            esc_html__( 'Personalizar', 'personalizador-relojes' )
        );
        echo '<div id="pr-total-price-display" style="display:none; margin-top:10px; font-weight:bold; font-size:16px; color:#2c3e50;"></div>';
    }

    /*--------------------------------------------------------------------------
     * 2. Cart Item Data — store customization reference
     *------------------------------------------------------------------------*/

    /**
     * Add customization data to cart item when product is added.
     *
     * @param array $cart_item_data Existing cart item data.
     * @param int   $product_id    Product ID.
     * @return array
     */
    public function add_cart_item_data( $cart_item_data, $product_id ) {
        if ( isset( $_POST['pr_customizations_count'] ) && (int) $_POST['pr_customizations_count'] > 0 ) {
            $count = (int) $_POST['pr_customizations_count'];
            $customizations = [];

            for ( $i = 0; $i < $count; $i++ ) {
                if ( isset( $_POST["pr_design_id_{$i}"] ) && isset( $_POST["pr_nonce_{$i}"] ) ) {
                    if ( wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST["pr_nonce_{$i}"] ) ), 'pr_add_to_cart' ) ) {
                        $customizations[] = [
                            'design_id' => sanitize_text_field( wp_unslash( $_POST["pr_design_id_{$i}"] ) ),
                            'surface'   => sanitize_text_field( wp_unslash( $_POST["pr_surface_{$i}"] ) ),
                        ];
                    }
                }
            }

            if ( ! empty( $customizations ) ) {
                $cart_item_data['pr_customizations'] = $customizations;
                $cart_item_data['unique_key'] = md5( microtime() . serialize( $customizations ) );
            }
        }

        return $cart_item_data;
    }

    /**
     * Display customization info in cart.
     *
     * @param array $item_data Cart item data for display.
     * @param array $cart_item Cart item.
     * @return array
     */
    public function display_cart_item_data( $item_data, $cart_item ) {
        if ( ! empty( $cart_item['pr_customizations'] ) ) {
            $surface_labels = [
                'tapa'           => 'Tapa del Reloj',
                'caja'           => 'Exterior de la Caja',
                'tapa_interior'  => 'Interior de la Caja (Foto)',
            ];

            foreach ( $cart_item['pr_customizations'] as $cust ) {
                $label = isset( $surface_labels[ $cust['surface'] ] ) ? $surface_labels[ $cust['surface'] ] : $cust['surface'];

                $item_data[] = [
                    'key'   => sprintf( __( 'Personalización (%s)', 'personalizador-relojes' ), $label ),
                    'value' => esc_html( $cust['design_id'] ),
                ];
            }
        }

        return $item_data;
    }

    /*--------------------------------------------------------------------------
     * 3. Fee for Customization
     *------------------------------------------------------------------------*/

    /**
     * Add the customization fee to the cart.
     *
     * @param WC_Cart $cart The WooCommerce cart object.
     */
    public function add_customization_fee( $cart ) {
        if ( is_admin() && ! defined( 'DOING_AJAX' ) ) {
            return;
        }

        $settings           = $this->get_settings();
        $customization_count = 0;

        foreach ( $cart->get_cart() as $cart_item ) {
            if ( ! empty( $cart_item['pr_customizations'] ) ) {
                $customization_count += count( $cart_item['pr_customizations'] ) * $cart_item['quantity'];
            }
        }

        if ( $customization_count > 0 ) {
            $total_fee = $customization_count * floatval( $settings['cost'] );
            $cart->add_fee(
                sprintf(
                    __( 'Personalización de reloj (%d)', 'personalizador-relojes' ),
                    $customization_count
                ),
                $total_fee,
                true // Taxable.
            );
        }
    }

    /*--------------------------------------------------------------------------
     * 4. Save Design to Order Meta
     *------------------------------------------------------------------------*/

    /**
     * Save the PNG path as order line item meta.
     *
     * @param WC_Order_Item_Product $item          Order item.
     * @param string                $cart_item_key  Cart item key.
     * @param array                 $values         Cart item data.
     * @param WC_Order              $order          The order.
     */
    public function save_order_item_meta( $item, $cart_item_key, $values, $order ) {
        if ( ! empty( $values['pr_customizations'] ) ) {
            $upload_dir = wp_upload_dir();
            $design_dir = $upload_dir['basedir'] . '/pr-designs/';
            
            $all_files = [];

            foreach ( $values['pr_customizations'] as $index => $cust ) {
                $design_id = $cust['design_id'];
                $surface   = $cust['surface'];
                $design_file = $design_dir . $design_id . '.png';

                $item->add_meta_data( "_pr_design_{$surface}", $design_id, true );

                if ( file_exists( $design_file ) ) {
                    $all_files[] = $design_file;
                    $item->add_meta_data(
                        "_pr_url_{$surface}",
                        $upload_dir['baseurl'] . '/pr-designs/' . $design_id . '.png',
                        true
                    );
                }

                // Adjuntar foto original a color (PNG y JPG) si existe
                $orig_png = $design_dir . $design_id . '_original.png';
                $orig_jpg = $design_dir . $design_id . '_original.jpg';
                if ( file_exists( $orig_png ) ) {
                    $all_files[] = $orig_png;
                }
                if ( file_exists( $orig_jpg ) ) {
                    $all_files[] = $orig_jpg;
                }
            }
            
            if ( ! empty( $all_files ) ) {
                $item->add_meta_data( '_pr_design_files', $all_files, true );
            }
        }
    }

    /*--------------------------------------------------------------------------
     * 5. Attach PNG to Admin Email
     *------------------------------------------------------------------------*/

    /**
     * Attach the design PNG to the new order admin notification email.
     *
     * @param array    $attachments Email attachments.
     * @param string   $email_id    Email identifier.
     * @param WC_Order $order       The order.
     * @param object   $email       Email object.
     * @return array
     */
    public function attach_design_to_email( $attachments, $email_id, $order, $email = null ) {
        // Only attach to new order email sent to admin.
        if ( 'new_order' !== $email_id || ! is_a( $order, 'WC_Order' ) ) {
            return $attachments;
        }

        foreach ( $order->get_items() as $item ) {
            $design_files = $item->get_meta( '_pr_design_files' );
            if ( ! empty( $design_files ) && is_array( $design_files ) ) {
                foreach ( $design_files as $file ) {
                    if ( file_exists( $file ) ) {
                        $attachments[] = $file;
                    }
                }
            }
        }

        return $attachments;
    }
}
