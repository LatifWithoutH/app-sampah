#!/bin/bash

# ====== KONFIGURASI ======
OUTPUT_FILE="buku-sampah-react-backup.txt"
EXCLUDE_PATTERNS=(
  "node_modules"
  "dist"
  ".git"
  ".vercel"
  "*.png"
  "*.jpg"
  "*.jpeg"
  "*.gif"
  "*.webp"
  "*.db"
  "*.sqlite"
  "*.log"
  "package-lock.json"  # Terlalu besar (~10000 baris)
  "backup.sh"
  "$OUTPUT_FILE"
)

# File extensions yang akan di-include
INCLUDE_EXTENSIONS=("*.js" "*.jsx" "*.ts" "*.tsx" "*.css" "*.html" "*.json" "*.md" "*.svg" "*.txt")

echo "🚀 Memulai backup project React ke dalam satu file TXT..."
echo "📂 File output: $OUTPUT_FILE"
echo ""

# Kosongkan file output jika sudah ada
> "$OUTPUT_FILE"

# Header
echo "=========================================" >> "$OUTPUT_FILE"
echo "BACKUP PROJECT: BUKU SAMPAH PWA (REACT)" >> "$OUTPUT_FILE"
echo "TANGGAL: $(date)" >> "$OUTPUT_FILE"
echo "=========================================" >> "$OUTPUT_FILE"
echo "" >> "$OUTPUT_FILE"

# Fungsi untuk cek apakah file harus di-exclude
should_exclude() {
  local file="$1"
  local basename=$(basename "$file")
  
  for pattern in "${EXCLUDE_PATTERNS[@]}"; do
    if [[ "$file" == *"$pattern"* ]] || [[ "$basename" == $pattern ]]; then
      return 0  # true = harus di-exclude
    fi
  done
  return 1  # false = jangan di-exclude
}

# Counter
file_count=0
total_lines=0

# Cari semua file dan proses
find . -type f \
  -not -path "./node_modules/*" \
  -not -path "./dist/*" \
  -not -path "./.git/*" \
  -not -path "./.vercel/*" \
  -not -name "*.png" \
  -not -name "*.jpg" \
  -not -name "*.jpeg" \
  -not -name "*.gif" \
  -not -name "*.webp" \
  -not -name "*.db" \
  -not -name "*.sqlite" \
  -not -name "*.log" \
  -not -name "package-lock.json" \
  -not -name "backup.sh" \
  -not -name "$OUTPUT_FILE" \
  | sort | while read -r file; do

    # Skip file biner (cek dengan file command)
    if file "$file" | grep -q "binary\|image\|executable"; then
      continue
    fi

    echo "📄 Memproses: $file"

    # Tulis pemisah & nama file
    echo "---------------------------------------------------" >> "$OUTPUT_FILE"
    echo "FILE PATH: $file" >> "$OUTPUT_FILE"
    echo "---------------------------------------------------" >> "$OUTPUT_FILE"
    
    # Tulis isi file
    cat "$file" >> "$OUTPUT_FILE"
    
    # Tambah baris kosong
    echo "" >> "$OUTPUT_FILE"
    echo "" >> "$OUTPUT_FILE"

    file_count=$((file_count + 1))
  done

# Hitung total baris
total_lines=$(wc -l < "$OUTPUT_FILE")

echo ""
echo "✅ Backup selesai!"
echo "📊 Statistik:"
echo "   - Jumlah file: $file_count"
echo "   - Total baris: $total_lines"
echo "   - Ukuran file: $(du -sh "$OUTPUT_FILE" | cut -f1)"
echo ""
echo "📝 File tersimpan di: $(pwd)/$OUTPUT_FILE"
