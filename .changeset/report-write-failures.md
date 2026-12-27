---
"petal": patch
---

When a pipe reader closes early, `petal scan`, `petal findings` and `petal help` now exit quietly with status 0. For other write failures, these commands identify stdout in the error message and exit with status 1.
