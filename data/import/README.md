# Legacy Import Files

Operational import SQL files are stored outside this repository.

Default secure import location:

```text
E:\question-bank-secure-backups\imports
```

When an initial import is required, copy the needed SQL file from the secure location into a temporary local path, run the reviewed import command, then remove the temporary copy after verification.

Do not commit SQL dumps, generated imports, or production data extracts to Git. Do not place import files in `apps/web/public` or any public directory.
