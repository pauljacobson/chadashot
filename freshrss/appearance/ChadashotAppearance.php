<?php
declare(strict_types=1);

final class FreshRSS_ChadashotAppearance {
	private const DEFAULTS = ['accent' => '#78acff', 'font' => 'serif'];

	public static function validAccent(mixed $value): bool {
		return is_string($value) && preg_match('/\A#[0-9a-f]{6}\z/i', $value) === 1;
	}

	public static function validFont(mixed $value): bool {
		return $value === 'serif' || $value === 'sans';
	}

	/** @return array{accent:string,font:string}|null */
	public static function read(string $username): ?array {
		$path = self::path($username);
		if (!is_file($path)) {
			return null;
		}
		$json = @file_get_contents($path);
		$preferences = is_string($json) ? json_decode($json, true) : null;
		if (!is_array($preferences) || !self::validAccent($preferences['accent'] ?? null) || !self::validFont($preferences['font'] ?? null)) {
			throw new RuntimeException('Could not read Chadashot appearance preferences.');
		}
		return ['accent' => $preferences['accent'], 'font' => $preferences['font']];
	}

	/** @param array{accent?:string,font?:string} $changes
	 *  @return array{accent:string,font:string}
	 */
	public static function save(string $username, array $changes, bool $initialize): array {
		$path = self::path($username);
		$lock = @fopen($path . '.lock', 'c');
		if ($lock === false) {
			throw new RuntimeException('Could not open the Chadashot appearance lock.');
		}
		try {
			if (!flock($lock, LOCK_EX)) {
				throw new RuntimeException('Could not lock Chadashot appearance preferences.');
			}
			// Merge under a per-account lock so two devices can change different fields.
			$previous = self::read($username);
			if ($initialize && $previous !== null) {
				return $previous;
			}
			$preferences = array_replace($previous ?? self::DEFAULTS, $changes);
			if ($preferences !== $previous) {
				$json = json_encode($preferences, JSON_THROW_ON_ERROR);
				$temp = $path . '.tmp';
				if (@file_put_contents($temp, $json) !== strlen($json) || !@rename($temp, $path)) {
					@unlink($temp);
					throw new RuntimeException('Could not save Chadashot appearance preferences.');
				}
			}
			return $preferences;
		} finally {
			fclose($lock);
		}
	}

	private static function path(string $username): string {
		if (!FreshRSS_user_Controller::checkUsername($username)) {
			throw new RuntimeException('Chadashot appearance requires a valid FreshRSS account.');
		}
		return USERS_PATH . '/' . $username . '/chadashot-appearance.json';
	}
}
