# Secure Backups

Do not store operational SQL dumps inside this repository.

Default backup location:

```text
E:\question-bank-secure-backups\postgresql
```

Run a backup with:

```powershell
powershell -ExecutionPolicy Bypass -File infrastructure/scripts/backup-db.ps1
```

Override the location with either:

```powershell
$env:QUESTION_BANK_BACKUP_DIR = "E:\question-bank-secure-backups\postgresql"
```

or:

```powershell
powershell -ExecutionPolicy Bypass -File infrastructure/scripts/backup-db.ps1 -OutputDirectory "E:\question-bank-secure-backups\postgresql"
```

The backup script writes `question-bank.sql` and `question-bank.sql.sha256` and keeps the latest 3 backup directories by default.

Restore only in a test environment unless there is a reviewed production recovery plan. Do not upload SQL dumps or backups to Git or file-sharing services unless they are encrypted with a trusted external tool. At-rest encryption should be provided by the host environment, such as BitLocker or a trusted encrypted archive workflow.
