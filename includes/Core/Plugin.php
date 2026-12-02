<?php
/**
 * DAME PWA Core Plugin Class.
 *
 * @package DAME_PWA
 */

declare(strict_types=1);

namespace DAME_PWA\Core;

/**
 * Class Plugin
 */
class Plugin {

	/**
	 * Unique instance of the plugin.
	 *
	 * @var ?Plugin
	 */
	private static ?Plugin $instance = null;

	/**
	 * Gets the unique instance.
	 *
	 * @return Plugin
	 */
	public static function get_instance(): self {
		if ( null === self::$instance ) {
			self::$instance = new self();
		}

		return self::$instance;
	}

	/**
	 * Private constructor for Singleton pattern.
	 */
	private function __construct() {}

	/**
	 * Run the plugin logic.
	 */
	public function run(): void {
		// Enregistre les assets frontend (bannière d'installation PWA).
		( new \DAME_PWA\Assets\FrontendAssets() )->init();

		// Enregistre l'URL de la PWA auprès du plugin principal DAME.
		add_filter( 'dame_pwa_url', array( $this, 'get_pwa_url' ) );

		// Expose l'URL du Web Worker Stockfish pour les modules tiers (comme ROI).
		add_filter( 'dame_pwa_stockfish_worker_url', array( $this, 'get_stockfish_worker_url' ) );

		// Intercepte les requêtes pour servir la PWA ou le manifest dès l'initialisation de WordPress.
		add_action( 'init', array( $this, 'handle_pwa_routing' ), 1 );

		// Assure que les fichiers .wasm sont servis avec le bon Content-Type si interceptés.
		add_action( 'init', array( $this, 'handle_wasm_mime_type' ) );

		// Injecte la balise du manifest dans le <head> de WordPress.
		add_action( 'wp_head', array( $this, 'inject_pwa_manifest_link' ) );

		// Notice d'administration si le plugin parent DAME n'est pas présent/actif.
		add_action( 'admin_notices', array( $this, 'check_parent_plugin_notice' ) );
	}

	/**
	 * Returns the entrypoint URL of the PWA.
	 *
	 * @return string
	 */
	public function get_pwa_url(): string {
		return \DAME_PWA_PLUGIN_URL . 'pwa/dist/index.html?v=' . \DAME_PWA_VERSION;
	}

	/**
	 * Returns the URL of the Stockfish Web Worker.
	 *
	 * @return string
	 */
	public function get_stockfish_worker_url(): string {
		return \DAME_PWA_PLUGIN_URL . 'pwa/dist/stockfish/stockfish.js';
	}

	/**
	 * Handles PWA routes and dynamic manifest output.
	 */
	public function handle_pwa_routing(): void {
        // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Déclencheur public en lecture seule via paramètre GET.
		if ( isset( $_GET['dame-manifest'] ) ) {
			$this->serve_dynamic_manifest();
		}

		$raw_request_uri = isset( $_SERVER['REQUEST_URI'] ) ? esc_url_raw( wp_unslash( $_SERVER['REQUEST_URI'] ) ) : '';

		$home_path   = trim( (string) wp_parse_url( home_url(), PHP_URL_PATH ), '/' );
		$request_uri = trim( (string) wp_parse_url( $raw_request_uri, PHP_URL_PATH ), '/' );

		if ( ! empty( $home_path ) && 0 === strpos( $request_uri, $home_path ) ) {
			$request_uri = trim( substr( $request_uri, strlen( $home_path ) ), '/' );
		}

		$clean_uri = strtolower( $request_uri );

		// 1. Redirection vers l'index.html de la PWA
		if ( 'pwa' === $clean_uri ) {
			$pwa_url = $this->get_pwa_url();
			wp_safe_redirect( $pwa_url, 302 );
			exit;
		}

		// 2. Génération dynamique du Manifest
		if ( 'dame-manifest.json' === $clean_uri || 'dame-manifest' === $clean_uri ) {
			$this->serve_dynamic_manifest();
		}

		// 3. Routage PWA autonome EEA (actif uniquement si ROI est activé).
		if ( defined( 'ROI_VERSION' ) ) {
			$this->handle_eea_routing( $raw_request_uri, $clean_uri );
		}
	}

	/**
	 * Returns the configured EEA slug.
	 *
	 * @return string
	 */
	private function get_eea_slug(): string {
		$slug = trim( (string) apply_filters( 'dame_pwa_eea_slug', 'eea' ), '/' );
		return '' !== $slug ? strtolower( $slug ) : 'eea';
	}

	/**
	 * Checks whether the current request targets the EEA scope.
	 *
	 * @return bool
	 */
	private function is_eea_request(): bool {
		if ( ! defined( 'ROI_VERSION' ) ) {
			return false;
		}
		$raw_uri  = isset( $_SERVER['REQUEST_URI'] ) ? esc_url_raw( wp_unslash( $_SERVER['REQUEST_URI'] ) ) : '';
		$home_dir = trim( (string) wp_parse_url( home_url(), PHP_URL_PATH ), '/' );
		$req_path = trim( (string) wp_parse_url( $raw_uri, PHP_URL_PATH ), '/' );
		if ( '' !== $home_dir && str_starts_with( $req_path, $home_dir ) ) {
			$req_path = trim( substr( $req_path, strlen( $home_dir ) ), '/' );
		}
		$eea_slug = $this->get_eea_slug();
		return $eea_slug === strtolower( $req_path ) || str_starts_with( strtolower( $req_path ), $eea_slug . '/' );
	}

	/**
	 * Handles routing for the standalone offline EEA PWA.
	 *
	 * @param string $raw_request_uri Raw request URI.
	 * @param string $clean_uri       Normalized relative path without leading/trailing slashes.
	 */
	private function handle_eea_routing( string $raw_request_uri, string $clean_uri ): void {
		$eea_slug = $this->get_eea_slug();
		$raw_path = (string) wp_parse_url( $raw_request_uri, PHP_URL_PATH );

		// Canonisation du slash final sur /eea -> /eea/.
		if ( $eea_slug === $clean_uri && ! str_ends_with( $raw_path, '/' ) ) {
			wp_safe_redirect( home_url( "/{$eea_slug}/" ), 301 );
			exit;
		}

		if ( $eea_slug === $clean_uri ) {
			$this->serve_eea_shell();
		}

		if ( "{$eea_slug}/sw.js" === $clean_uri ) {
			$this->serve_eea_sw( $eea_slug );
		}

		if ( "{$eea_slug}/manifest.webmanifest" === $clean_uri ) {
			$this->serve_eea_manifest( $eea_slug );
		}

		if ( "{$eea_slug}/version.json" === $clean_uri ) {
			$this->serve_eea_version();
		}
	}

	/**
	 * Serves the EEA HTML shell with dynamic asset base substitution.
	 */
	private function serve_eea_shell(): void {
		$html_path = \DAME_PWA_PLUGIN_DIR . 'pwa/dist-eea/index.html';
		if ( ! file_exists( $html_path ) ) {
			status_header( 404 );
			exit;
		}

		if ( ! defined( 'DONOTCACHEPAGE' ) ) {
			define( 'DONOTCACHEPAGE', true );
		}
		if ( ob_get_length() ) {
			ob_clean();
		}

		$assets_base = \DAME_PWA_PLUGIN_URL . 'pwa/dist-eea/';
		// phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Reading local built HTML shell.
		$content     = (string) file_get_contents( $html_path );
		$runtime_var = '<script>window.__EEA_ASSETS_BASE__=' . wp_json_encode( $assets_base ) . ';</script>';
		$content     = str_replace( '</head>', $runtime_var . "\n  </head>", $content );
		$content     = str_replace( '/__EEA_ASSETS_BASE__/', $assets_base, $content );

		header( 'Content-Type: text/html; charset=utf-8' );
		header( 'Cache-Control: no-cache, must-revalidate' );
		// phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Prebuilt static HTML shell with escaped asset base URL.
		echo $content;
		exit;
	}

	/**
	 * Serves the EEA Service Worker with Service-Worker-Allowed header.
	 *
	 * @param string $eea_slug Configured EEA slug.
	 */
	private function serve_eea_sw( string $eea_slug ): void {
		$sw_path = \DAME_PWA_PLUGIN_DIR . 'pwa/dist-eea/sw.js';
		if ( ! file_exists( $sw_path ) ) {
			status_header( 404 );
			exit;
		}

		if ( ! defined( 'DONOTCACHEPAGE' ) ) {
			define( 'DONOTCACHEPAGE', true );
		}
		if ( ob_get_length() ) {
			ob_clean();
		}

		$assets_base = \DAME_PWA_PLUGIN_URL . 'pwa/dist-eea/';
		$scope_path  = (string) wp_parse_url( home_url( "/{$eea_slug}/" ), PHP_URL_PATH );
		$scope_path  = '' !== $scope_path ? $scope_path : "/{$eea_slug}/";

		// phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Reading local built Service Worker script.
		$content = (string) file_get_contents( $sw_path );
		$content = str_replace( '/__EEA_ASSETS_BASE__/', $assets_base, $content );

		header( 'Content-Type: application/javascript; charset=utf-8' );
		header( 'Service-Worker-Allowed: ' . $scope_path );
		header( 'Cache-Control: no-store, no-cache, must-revalidate' );
		// phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Prebuilt Service Worker JavaScript bundle.
		echo $content;
		exit;
	}

	/**
	 * Serves the dynamic Web App Manifest for EEA.
	 *
	 * @param string $eea_slug Configured EEA slug.
	 */
	private function serve_eea_manifest( string $eea_slug ): void {
		if ( ! defined( 'DONOTCACHEPAGE' ) ) {
			define( 'DONOTCACHEPAGE', true );
		}
		if ( ob_get_length() ) {
			ob_clean();
		}

		$eea_url     = home_url( "/{$eea_slug}/" );
		$icon_192    = \DAME_PWA_PLUGIN_URL . 'pwa/dist-eea/assets/icon/icon-eea-192.png';
		$icon_512    = \DAME_PWA_PLUGIN_URL . 'pwa/dist-eea/assets/icon/icon-eea-512.png';
		$fallback192 = \DAME_PWA_PLUGIN_URL . 'pwa/dist/assets/icon/icon-192.png';
		$fallback512 = \DAME_PWA_PLUGIN_URL . 'pwa/dist/assets/icon/icon-512.png';

		$icon_192_url = file_exists( \DAME_PWA_PLUGIN_DIR . 'pwa/dist-eea/assets/icon/icon-eea-192.png' ) ? $icon_192 : $fallback192;
		$icon_512_url = file_exists( \DAME_PWA_PLUGIN_DIR . 'pwa/dist-eea/assets/icon/icon-eea-512.png' ) ? $icon_512 : $fallback512;

		header( 'Content-Type: application/manifest+json; charset=utf-8' );
		header( 'Cache-Control: public, max-age=3600' );
		echo wp_json_encode(
			array(
				'id'               => $eea_url,
				'name'             => "École d'Échecs Autonome",
				'short_name'       => 'EEA',
				'start_url'        => $eea_url,
				'scope'            => $eea_url,
				'display'          => 'standalone',
				'background_color' => '#ffffff',
				'theme_color'      => '#ffffff',
				'icons'            => array(
					array(
						'src'     => $icon_192_url,
						'sizes'   => '192x192',
						'type'    => 'image/png',
						'purpose' => 'any maskable',
					),
					array(
						'src'     => $icon_512_url,
						'sizes'   => '512x512',
						'type'    => 'image/png',
						'purpose' => 'any maskable',
					),
				),
			)
		);
		exit;
	}

	/**
	 * Serves the EEA version.json file with no-store cache headers.
	 */
	private function serve_eea_version(): void {
		$version_path = \DAME_PWA_PLUGIN_DIR . 'pwa/dist-eea/version.json';
		if ( ! file_exists( $version_path ) ) {
			status_header( 404 );
			exit;
		}

		if ( ! defined( 'DONOTCACHEPAGE' ) ) {
			define( 'DONOTCACHEPAGE', true );
		}
		if ( ob_get_length() ) {
			ob_clean();
		}

		header( 'Content-Type: application/json; charset=utf-8' );
		header( 'Cache-Control: no-store, no-cache, must-revalidate' );
		// phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Reading local version.json file.
		$decoded = json_decode( (string) file_get_contents( $version_path ), true );
		echo wp_json_encode( is_array( $decoded ) ? $decoded : array() );
		exit;
	}

	/**
	 * Outputs the dynamic JSON web manifest.
	 */
	private function serve_dynamic_manifest(): void {
		if ( ob_get_length() ) {
			ob_clean();
		}

		$site_icon_192 = get_site_icon_url( 192 );
		$site_icon_512 = get_site_icon_url( 512 );

		$icon_192_url = ! empty( $site_icon_192 ) ? $site_icon_192 : \DAME_PWA_PLUGIN_URL . 'pwa/dist/assets/icon/icon-192.png';
		$icon_512_url = ! empty( $site_icon_512 ) ? $site_icon_512 : \DAME_PWA_PLUGIN_URL . 'pwa/dist/assets/icon/icon-512.png';

		header( 'Content-Type: application/manifest+json; charset=utf-8' );
		header( 'Cache-Control: public, max-age=3600' );
		echo wp_json_encode(
			array(
				'name'             => get_bloginfo( 'name' ),
				'short_name'       => get_bloginfo( 'name' ),
				'start_url'        => home_url( '/pwa' ),
				'display'          => 'standalone',
				'background_color' => '#ffffff',
				'theme_color'      => '#ffffff',
				'icons'            => array(
					array(
						'src'     => $icon_192_url,
						'sizes'   => '192x192',
						'type'    => 'image/png',
						'purpose' => 'any',
					),
					array(
						'src'     => $icon_192_url,
						'sizes'   => '192x192',
						'type'    => 'image/png',
						'purpose' => 'maskable',
					),
					array(
						'src'     => $icon_512_url,
						'sizes'   => '512x512',
						'type'    => 'image/png',
						'purpose' => 'any',
					),
					array(
						'src'     => $icon_512_url,
						'sizes'   => '512x512',
						'type'    => 'image/png',
						'purpose' => 'maskable',
					),
				),
			)
		);
		exit;
	}

	/**
	 * Ensures .wasm static files are served with the proper Content-Type application/wasm
	 * if requested through WordPress URL rewrites.
	 */
	public function handle_wasm_mime_type(): void {
		$raw_uri = isset( $_SERVER['REQUEST_URI'] ) ? esc_url_raw( wp_unslash( $_SERVER['REQUEST_URI'] ) ) : '';
		$path    = (string) wp_parse_url( $raw_uri, PHP_URL_PATH );

		if ( str_ends_with( $path, 'stockfish.wasm' ) ) {
			$is_eea    = str_contains( $path, 'dist-eea' );
			$file_path = $is_eea
				? \DAME_PWA_PLUGIN_DIR . 'pwa/dist-eea/stockfish/stockfish.wasm'
				: \DAME_PWA_PLUGIN_DIR . 'pwa/dist/stockfish/stockfish.wasm';
			if ( file_exists( $file_path ) ) {
				if ( ob_get_length() ) {
					ob_clean();
				}
				header( 'Content-Type: application/wasm' );
				header( 'Content-Length: ' . filesize( $file_path ) );
				header( 'Cache-Control: public, max-age=2592000' );
				// phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_readfile -- Direct binary streaming of WASM file to client.
				readfile( $file_path );
				exit;
			}
		}
	}

	/**
	 * Injects the PWA manifest link in the HTML head.
	 */
	public function inject_pwa_manifest_link(): void {
		if ( ! is_admin() && ! $this->is_eea_request() ) {
			$manifest_url = add_query_arg( 'dame-manifest', '1', home_url( '/' ) );
			echo '<link rel="manifest" href="' . esc_url( $manifest_url ) . '">' . "\n";
		}
	}

	/**
	 * Displays an admin notice if DAME main plugin is missing.
	 */
	public function check_parent_plugin_notice(): void {
		if ( ! defined( 'DAME_VERSION' ) && current_user_can( 'activate_plugins' ) ) {
			echo '<div class="notice notice-warning"><p>';
			echo esc_html__( 'Le plugin DAME - PWA nécessite que le plugin principal DAME soit activé.', 'dame-pwa' );
			echo '</p></div>';
		}
	}
}
