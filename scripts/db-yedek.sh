#!/usr/bin/env bash
# DATABASE_URL ile pg_dump alır, tarihli sıkıştırılmış dosyaya yazar, son N yedeği tutar.
#   DATABASE_URL=postgres://... scripts/db-yedek.sh [hedef-klasör]
# Ortam: BACKUP_DIR (varsayılan ./yedekler), BACKUP_KEEP (varsayılan 14). `railway` CLI gerekmez; yalnız pg_dump.
# Railway iç adresi (postgres.railway.internal) dışarıdan çözülmez: yerelden ya da cron'dan çalıştıracaksan
# panelden "TCP Proxy / public" DATABASE_PUBLIC_URL değerini ver. Parolayı komut satırına yazma; ortam değişkeni kullan.
set -euo pipefail

: "${DATABASE_URL:?DATABASE_URL tanımlı değil}"
DIR="${1:-${BACKUP_DIR:-./yedekler}}"
KEEP="${BACKUP_KEEP:-14}"
[[ "$KEEP" =~ ^[1-9][0-9]*$ ]] || { echo "BACKUP_KEEP pozitif tam sayı olmalı: $KEEP" >&2; exit 2; }
command -v pg_dump >/dev/null || { echo "pg_dump bulunamadı (postgresql-client kur)" >&2; exit 2; }

mkdir -p "$DIR"
chmod 700 "$DIR"
STAMP="$(date +%Y%m%d-%H%M%S)"
OUT="$DIR/db-$STAMP.sql.gz"
TMP="$OUT.partial"
trap 'rm -f "$TMP"' EXIT

# --no-owner/--no-privileges: başka bir veritabanına geri yüklemeyi kolaylaştırır. pipefail: pg_dump düşerse betik de düşer.
umask 077
pg_dump --no-owner --no-privileges --dbname="$DATABASE_URL" | gzip -9 > "$TMP"
[ -s "$TMP" ] || { echo "Boş yedek, iptal" >&2; exit 1; }
gzip -t "$TMP"
mv "$TMP" "$OUT"
trap - EXIT

# Son KEEP yedeği tut (ad tarihe göre sıralanır)
mapfile -t OLD < <(ls -1 "$DIR"/db-*.sql.gz 2>/dev/null | sort | head -n -"$KEEP")
for f in "${OLD[@]}"; do [ -n "$f" ] && rm -f -- "$f"; done

echo "Yedek alındı: $OUT ($(du -h "$OUT" | cut -f1)); tutulan: $(ls -1 "$DIR"/db-*.sql.gz | wc -l)/$KEEP"
