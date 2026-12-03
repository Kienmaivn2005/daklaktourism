<?php
/**
 * Plugin Name: Dak Lak Tourism Mobile Catalog API
 * Description: Publishes the site's public tourism listings to the Dak Lak Tourism app.
 * Version: 1.1.1
 * Requires PHP: 7.4
 */

defined( 'ABSPATH' ) || exit;

add_action(
	'rest_api_init',
	static function () {
		register_rest_route(
			'daklak-tourism/v1',
			'/catalog',
			array(
				'methods'             => WP_REST_Server::READABLE,
				'callback'            => 'daklak_tourism_mobile_v111_catalog',
				'permission_callback' => '__return_true',
			),
			true
		);
	}
);

add_filter(
	'rest_pre_serve_request',
	static function ( $served, $result, $request, $server ) {
		if ( 0 !== strpos( $request->get_route(), '/daklak-tourism/v1/catalog' ) ) {
			return $served;
		}

		header( 'Access-Control-Allow-Origin: *' );
		header( 'Access-Control-Allow-Methods: GET, OPTIONS' );
		header( 'Access-Control-Allow-Headers: Accept, Content-Type' );
		header( 'Cache-Control: no-store, max-age=0' );

		return $served;
	},
	10,
	4
);

function daklak_tourism_mobile_v111_catalog() {
	$post_types = get_post_types( array( 'public' => true ), 'objects' );
	$items      = array();
	$locations  = array();

	foreach ( $post_types as $post_type ) {
		$category = daklak_tourism_mobile_v111_category( $post_type );
		if ( null === $category ) {
			continue;
		}

		$query = new WP_Query(
			array(
				'post_type'              => $post_type->name,
				'post_status'            => 'publish',
				'posts_per_page'         => 500,
				'orderby'                => 'modified',
				'order'                  => 'DESC',
				'no_found_rows'          => true,
				'ignore_sticky_posts'    => true,
				'update_post_meta_cache' => false,
			)
		);

		foreach ( $query->posts as $post ) {
			$facets = daklak_tourism_mobile_v111_facets( $post, $locations );
			$excerpt = $post->post_excerpt ? $post->post_excerpt : $post->post_content;
			$image   = get_the_post_thumbnail_url( $post->ID, 'large' );

			if ( ! $image && preg_match( '/<img[^>]+src=["\']([^"\']+)["\']/i', $post->post_content, $match ) ) {
				$image = $match[1];
			}

			$items[] = array(
				'id'          => $post->post_type . ':' . $post->ID,
				'title'       => wp_specialchars_decode( wp_strip_all_tags( get_the_title( $post ) ), ENT_QUOTES ),
				'excerpt'     => wp_trim_words(
					wp_specialchars_decode( wp_strip_all_tags( strip_shortcodes( $excerpt ) ), ENT_QUOTES ),
					38,
					'…'
				),
				'image'       => $image ? esc_url_raw( $image ) : null,
				'href'        => esc_url_raw( get_permalink( $post ) ),
				'category'    => $category,
				'facets'      => $facets,
				'updatedAt'   => get_post_modified_time( 'c', true, $post ),
				'publishedAt' => get_post_time( 'c', true, $post ),
				'price'       => daklak_tourism_mobile_v111_public_number(
					$post->ID,
					array( 'price', 'min_price', 'price_from', 'hotel_min_price', 'tour_min_price' )
				),
				'rating'      => daklak_tourism_mobile_v111_public_number( $post->ID, array( 'rate', 'rating' ) ),
				'stars'       => daklak_tourism_mobile_v111_public_number( $post->ID, array( 'star_rate', 'hotel_star' ) ),
			);
		}

		wp_reset_postdata();
	}

	usort(
		$items,
		static function ( $left, $right ) {
			return strcmp( $right['updatedAt'], $left['updatedAt'] );
		}
	);

	return new WP_REST_Response(
		array(
			'updatedAt' => gmdate( 'c' ),
			'items'     => $items,
			'locations' => array_values( $locations ),
		),
		200,
		array( 'Cache-Control' => 'no-store, max-age=0' )
	);
}

function daklak_tourism_mobile_v111_category( $post_type ) {
	if ( 'post' === $post_type->name ) {
		return 'article';
	}

	$rewrite = isset( $post_type->rewrite['slug'] ) ? $post_type->rewrite['slug'] : '';
	$source  = strtolower( $post_type->name . ' ' . $post_type->label . ' ' . $rewrite );

	if ( preg_match( '/hotel|accommodation|khach-san|luu-tru/', $source ) ) {
		return 'hotel';
	}
	if ( preg_match( '/tour|itinerary/', $source ) ) {
		return 'tour';
	}
	if ( preg_match( '/activity|activities|hoat-dong/', $source ) ) {
		return 'activity';
	}
	if ( preg_match( '/car|rental|transfer|service|dich-vu/', $source ) ) {
		return 'service';
	}
	if ( preg_match( '/location|destination|diem-den/', $source ) ) {
		return 'destination';
	}

	return null;
}

function daklak_tourism_mobile_v111_facets( $post, &$locations ) {
	$facets     = array();
	$taxonomies = get_object_taxonomies( $post->post_type, 'objects' );

	foreach ( $taxonomies as $taxonomy ) {
		if ( empty( $taxonomy->public ) ) {
			continue;
		}

		$terms = wp_get_object_terms( $post->ID, $taxonomy->name );
		if ( is_wp_error( $terms ) ) {
			continue;
		}

		$group = ! empty( $taxonomy->labels->singular_name )
			? $taxonomy->labels->singular_name
			: $taxonomy->label;

		foreach ( $terms as $term ) {
			$facets[] = array(
				'id'       => (int) $term->term_id,
				'taxonomy' => $taxonomy->name,
				'group'    => wp_strip_all_tags( $group ),
				'slug'     => $term->slug,
				'name'     => wp_strip_all_tags( $term->name ),
			);

			$location_source = strtolower( $taxonomy->name . ' ' . $group );
			if ( preg_match( '/location|destination|diem-den/', $location_source ) ) {
				$locations[ $term->term_id ] = array(
					'id'   => (int) $term->term_id,
					'name' => wp_strip_all_tags( $term->name ),
					'slug' => $term->slug,
				);
			}
		}
	}

	return $facets;
}

function daklak_tourism_mobile_v111_public_number( $post_id, $keys ) {
	foreach ( $keys as $key ) {
		$value = get_post_meta( $post_id, $key, true );
		if ( is_scalar( $value ) && is_numeric( $value ) ) {
			return (float) $value;
		}
	}

	return null;
}
