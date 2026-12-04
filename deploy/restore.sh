#!/bin/sh
# Khôi phục database từ một file sao lưu. GHI ĐÈ dữ liệu hiện có.
# Chạy ở thư mục gốc của dự án:  sh deploy/restore.sh backups/mathlab-....sql.gz
set -eu
[ -f "${1:-}" ] || { echo "Cách dùng: sh deploy/restore.sh <file.sql.gz>" >&2; exit 1; }
gzip -dc "$1" | docker compose exec -T db sh -c 'psql -q -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
echo "Đã khôi phục từ $1"
