from django.core.cache import cache


def get_cache_version(namespace):
    """Return the current integer cache version for a namespace in O(1)."""
    key = f"ver:{namespace}"
    ver = cache.get(key)
    if ver is None:
        cache.set(key, 1, None)
        return 1
    return ver


def bump_cache_version(namespace):
    """Invalidate all keys in a namespace in O(1) by incrementing its version."""
    key = f"ver:{namespace}"
    try:
        cache.incr(key)
    except ValueError:
        cache.set(key, 2, None)
