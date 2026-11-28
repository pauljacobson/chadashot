<?php
declare(strict_types=1);

final class FreshRSS_chadashotAppearance_Controller extends FreshRSS_ActionController {
	public function indexAction(): void {
		$username = Minz_User::name() ?? '';
		if (!FreshRSS_Auth::hasAccess() || !FreshRSS_user_Controller::checkUsername($username)) {
			self::respond(null, 403);
		}

		$method = $_SERVER['REQUEST_METHOD'] ?? '';
		try {
			if ($method === 'GET') {
				self::respond(FreshRSS_ChadashotAppearance::read($username));
			}
			if ($method !== 'POST') {
				header('Allow: GET, POST');
				self::respond(null, 405);
			}
			if (!FreshRSS_Auth::isCsrfOk()) {
				self::respond(null, 403);
			}

			$changes = [];
			if (array_key_exists('accent', $_POST)) {
				if (!FreshRSS_ChadashotAppearance::validAccent($_POST['accent'])) {
					self::respond(null, 400);
				}
				$changes['accent'] = strtolower($_POST['accent']);
			}
			if (array_key_exists('font', $_POST)) {
				if (!FreshRSS_ChadashotAppearance::validFont($_POST['font'])) {
					self::respond(null, 400);
				}
				$changes['font'] = $_POST['font'];
			}
			if ($changes === []) {
				self::respond(null, 400);
			}
			$preferences = FreshRSS_ChadashotAppearance::save($username, $changes, ($_POST['initialize'] ?? '') === '1');
			invalidateHttpCache();
			self::respond($preferences);
		} catch (RuntimeException $error) {
			Minz_Log::error($error->getMessage());
			self::respond(null, 500);
		}
	}

	/** @param array{accent:string,font:string}|null $preferences */
	private static function respond(?array $preferences, int $status = 200): never {
		http_response_code($status);
		header('Content-Type: application/json; charset=UTF-8');
		header('Cache-Control: private, no-store');
		echo json_encode($preferences, JSON_THROW_ON_ERROR);
		exit();
	}
}
