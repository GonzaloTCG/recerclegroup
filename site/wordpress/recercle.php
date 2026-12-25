<?php
/**
 * Plugin Name: Recercle
 * Description: Idiomas (inglés y español) y ajustes de carga de la web de Recercle. Código propio, sin dependencias.
 * Version: 1.0.0
 * Author: The Cloud Group
 *
 * Se instala en wp-content/mu-plugins. Fuente: site/wordpress/recercle.php del repositorio.
 */

defined( 'ABSPATH' ) || exit;

/** Página en inglés => página en español. Al crear una página nueva en los dos idiomas, añádela aquí. */
const RCL_PAIRS = array(
	27 => 218, // Home / Inicio
	28 => 219, // Who are we / Quiénes somos
	29 => 220, // Start your business / Empieza tu negocio
	30 => 221, // Stock work process / Cómo trabajamos el stock
	31 => 222, // Licenses / Licencias
	32 => 223, // Ethical engagement / Compromiso ético
	33 => 224, // Contact / Contacto
);

/** Texto alternativo en español, por nombre de archivo. */
const RCL_ALT_ES = array(
	'man-sunglasses'      => 'Hombre con gafas de sol sobre fondo beige',
	'sewing-button'       => 'Manos abrochando un botón en una tela oscura',
	'reusable-bags'       => 'Persona con bolsas reutilizables ante una tienda de ropa',
	'three-women'         => 'Tres mujeres sonriendo, una junto a otra',
	'world-map'           => 'Mapa del mundo hecho con puntos',
	'jeans'               => 'Detalle de unos vaqueros y una tela estampada',
	'sewing-worker'       => 'Trabajador sonriente ante una máquina de coser',
	'tailor'              => 'Sastre junto a un maniquí',
	'colourful-coat'      => 'Mujer con un abrigo de colores',
	'shoe-shelves'        => 'Estanterías con zapatos y bolsos',
	'clothes-rail'        => 'Prendas colgadas en un perchero',
	'blazer'              => 'Mujer con americana de pata de gallo y gafas de sol',
	'in-the-field'        => 'Persona caminando por un campo verde',
	'thread-spools'       => 'Bobinas de hilo de colores',
	'clothing-collection' => 'Dos personas clasificando bolsas de ropa en un punto de recogida',
	'folded-denim'        => 'Persona con un montón de vaqueros doblados',
	'recycling-box'       => 'Mujer guardando ropa en una caja de reciclaje',
);

/*
 * LiteSpeed Cache. Lo que se fija aquí manda sobre su panel.
 * Sin modo invitado (recarga la primera visita) y con JS diferido, no retrasado
 * (retrasado, el menú del móvil necesita dos toques).
 */
define( 'LITESPEED_CONF', true );
define( 'LITESPEED_CONF__GUEST', false );
define( 'LITESPEED_CONF__OPTM__CSS_MIN', true );
define( 'LITESPEED_CONF__OPTM__CSS_COMB', true );
define( 'LITESPEED_CONF__OPTM__JS_MIN', true );
define( 'LITESPEED_CONF__OPTM__JS_DEFER', 1 );
define( 'LITESPEED_CONF__OPTM__HTML_MIN', true );
define( 'LITESPEED_CONF__OPTM__EMOJI_RM', true );

/* ---------- Idiomas ---------- */

function rcl_is_es() {
	return is_page() && in_array( get_queried_object_id(), RCL_PAIRS, true );
}

/** Direcciones de la página actual en cada idioma, o vacío si no tiene pareja publicada. */
function rcl_versions() {
	$id = is_page() ? get_queried_object_id() : 0;
	$en = isset( RCL_PAIRS[ $id ] ) ? $id : array_search( $id, RCL_PAIRS, true );
	if ( ! $en || 'publish' !== get_post_status( RCL_PAIRS[ $en ] ) || 'publish' !== get_post_status( $en ) ) {
		return array();
	}
	return array(
		'en' => get_permalink( $en ),
		'es' => get_permalink( RCL_PAIRS[ $en ] ),
	);
}

add_filter( 'language_attributes', function ( $attrs ) {
	return ! is_admin() && rcl_is_es() ? preg_replace( '/lang="[^"]*"/', 'lang="es-ES"', $attrs ) : $attrs;
} );

add_action( 'wp_head', function () {
	$urls = rcl_versions();
	if ( ! $urls ) {
		return;
	}
	foreach ( $urls as $lang => $url ) {
		printf( '<link rel="alternate" hreflang="%s" href="%s">' . "\n", esc_attr( $lang ), esc_url( $url ) );
	}
	printf( '<link rel="alternate" hreflang="x-default" href="%s">' . "\n", esc_url( $urls['en'] ) );
}, 1 );

add_filter( 'document_title_parts', function ( $parts ) {
	if ( is_page( RCL_PAIRS[27] ) ) {
		return array( 'title' => get_bloginfo( 'name' ), 'tagline' => 'Amo la moda circular' );
	}
	return $parts;
} );

/** El elemento de menú con la clase rcl-lang lleva siempre a esta misma página en el otro idioma. */
add_filter( 'wp_nav_menu_objects', function ( $items ) {
	$urls = rcl_versions();
	foreach ( $items as $item ) {
		if ( in_array( 'rcl-lang', (array) $item->classes, true ) && $urls ) {
			$item->url = $urls[ rcl_is_es() ? 'en' : 'es' ];
		}
	}
	return $items;
} );

add_filter( 'nav_menu_link_attributes', function ( $atts, $item ) {
	if ( in_array( 'rcl-lang', (array) $item->classes, true ) ) {
		$to                 = rcl_is_es() ? 'en' : 'es';
		$atts['lang']       = $to;
		$atts['hreflang']   = $to;
		$atts['aria-label'] = 'en' === $to ? 'EN, view this page in English' : 'ES, ver esta página en español';
	}
	return $atts;
}, 10, 2 );

add_filter( 'gettext', function ( $text, $source ) {
	static $es = array(
		'Skip to content' => 'Ir al contenido',
		'Menu Toggle'     => 'Abrir o cerrar el menú',
		'Menu'            => 'Menú',
	);
	return isset( $es[ $source ] ) && ! is_admin() && did_action( 'wp' ) && rcl_is_es() ? $es[ $source ] : $text;
}, 10, 2 );

/* ---------- Carga ---------- */

function rcl_is_front() {
	return ! is_admin() && ! is_user_logged_in() && ! isset( $_GET['elementor-preview'] );
}

add_action( 'wp_enqueue_scripts', function () {
	if ( ! rcl_is_front() ) {
		return;
	}
	$styles  = array( 'hostinger-reach-subscription-block', 'hello-elementor-header-footer', 'elementor-gf-local-roboto', 'elementor-gf-local-robotoslab' );
	$scripts = array( 'hostinger-reach-embed', 'hello-theme-frontend' );
	if ( ! is_page( array( 33, RCL_PAIRS[33] ) ) ) {
		$styles[]  = 'contact-form-7';
		$scripts[] = 'contact-form-7';
		$scripts[] = 'swv';
	}
	$drop = function () use ( $styles, $scripts ) {
		array_map( 'wp_dequeue_style', $styles );
		array_map( 'wp_dequeue_script', $scripts );
	};
	add_action( 'wp_print_styles', $drop, 100 );
	add_action( 'wp_print_footer_scripts', $drop, 1 );
	$drop();
}, 1000 );

add_action( 'wp_default_scripts', function ( $scripts ) {
	if ( ! is_admin() && isset( $scripts->registered['jquery'] ) ) {
		$scripts->registered['jquery']->deps = array_diff( $scripts->registered['jquery']->deps, array( 'jquery-migrate' ) );
		$scripts->add_data( 'jquery', 'group', 1 );
		$scripts->add_data( 'jquery-core', 'group', 1 );
	}
} );

/** Las dos tipografías de la marca, en su archivo latino, se piden antes que el CSS. */
add_action( 'wp_head', function () {
	$dir = '/uploads/elementor/google-fonts/fonts/';
	foreach ( array( 'outfit-97312486.woff2', 'figtree-3c512d8e.woff2' ) as $font ) {
		if ( file_exists( WP_CONTENT_DIR . $dir . $font ) ) {
			printf( '<link rel="preload" as="font" type="font/woff2" href="%s" crossorigin>' . "\n", esc_url( content_url( $dir . $font ) ) );
		}
	}
}, 2 );

/** Fotos: tamaño real en pantalla, prioridad sólo para la primera y alternativa en español. */
add_filter( 'wp_content_img_tag', function ( $img ) {
	static $first = true;
	if ( ! is_page() || ! preg_match( '#/([\w-]+?)(?:-\d+x\d+)?\.(?:avif|webp|jpe?g|png)"#', $img, $src ) || 0 === strpos( $src[1], 'recercle-film' ) ) {
		return $img;
	}
	if ( rcl_is_es() && isset( RCL_ALT_ES[ $src[1] ] ) ) {
		$img = preg_replace( '/ alt="[^"]*"/', ' alt="' . esc_attr( RCL_ALT_ES[ $src[1] ] ) . '"', $img );
	}
	$width = preg_match( '/ width="(\d+)"/', $img, $w ) ? (int) $w[1] : 0;
	$sizes = 'man-sunglasses' === $src[1]
		? '(max-width:767px) 366px, (max-width:1024px) 432px, 684px'
		: ( $width >= 1200 ? '100vw' : '(max-width:767px) 100vw, 660px' );
	$img   = preg_replace( '/ (?:loading|fetchpriority|sizes)="[^"]*"/', '', $img );
	$extra = ( $first ? 'fetchpriority="high"' : 'loading="lazy"' ) . ' sizes="' . $sizes . '"';
	$first = false;
	return str_replace( '<img', '<img ' . $extra, $img );
}, 20 );

/** El mapa de cierre está en la plantilla del pie, que no pasa por el filtro anterior. */
add_filter( 'elementor/frontend/the_content', function ( $html ) {
	return preg_replace_callback( '/<img\b[^>]*\/world-map\.[^>]*>/', function ( $m ) {
		$img = $m[0];
		if ( false === strpos( $img, ' loading=' ) ) {
			$img = str_replace( '<img', '<img loading="lazy" decoding="async"', $img );
		}
		return rcl_is_es() ? preg_replace( '/ alt="[^"]*"/', ' alt="' . esc_attr( RCL_ALT_ES['world-map'] ) . '"', $img ) : $img;
	}, $html );
}, 30 );
