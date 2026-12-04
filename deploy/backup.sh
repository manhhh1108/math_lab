#!/bin/sh
# Sao lưu toàn bộ database ra một file nén có ngày giờ trong tên.
# Chạy ở thư mục gốc của dự án:  sh deploy/backup.sh [thư-mục-lưu]
set -eu
dir="${1:-backups}"
mkdir -p "$dir"
file="$dir/mathlab-$(date +%Y%m%d-%H%M%S).sql.gz"
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists' | gzip > "$file"
# File rỗng nghĩa là pg_dump hỏng; đừng để nó trông như một bản sao lưu tốt.
[ "$(gzip -dc "$file" | head -c 1 | wc -c)" -eq 1 ] || { echo "Sao lưu thất bại" >&2; rm -f "$file"; exit 1; }
echo "Đã lưu $file"
