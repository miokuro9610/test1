#!/usr/bin/env bash
set -euo pipefail

# 使い方:
#   bash zip_png_sequence.sh
#   bash zip_png_sequence.sh a_wave_ output_png.zip
#
# 第1引数: 連番PNGのプレフィックス（デフォルト: a_wave_）
# 第2引数: 出力ZIP名（デフォルト: <prefix>png_sequence.zip）

PREFIX="${1:-a_wave_}"
ZIP_NAME="${2:-${PREFIX}png_sequence.zip}"

shopt -s nullglob
files=( "${PREFIX}"*.png )
shopt -u nullglob

if [ ${#files[@]} -eq 0 ]; then
  echo "PNGが見つかりません: ${PREFIX}*.png"
  echo "先にブラウザで連番PNGを書き出してください。"
  exit 1
fi

echo "ZIPを作成中: ${ZIP_NAME}"
zip -q -9 "${ZIP_NAME}" "${files[@]}"
echo "完了: ${ZIP_NAME}"
echo "対象ファイル数: ${#files[@]}"
