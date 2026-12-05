#!/bin/zsh
# 用 Codex 平行出一批概念圖。用法：tools/gen_concepts.sh "key[:參考圖1,參考圖2]" ...
#   每個 key 對應 art/prompts/<key>.txt，輸出 art/concept/<key>.png。
#   參考圖是 art/concept/ 底下的檔名（不含 .png），不寫就用觀音＋關公；原始畫風參考圖一定會附上。
#   Codex 不在 PATH 上，可用環境變數 CODEX 指定位置。
set -u
CODEX=${CODEX:-/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex}
PROJ="${0:A:h:h}"
cd "$PROJ" || exit 1
mkdir -p art/logs
STYLE_REF=(畫風參考/*.jpg)
for arg in "$@"; do
  n=${arg%%:*}; refs=${arg#*:}; [[ "$arg" == *:* ]] || refs="guanyin,guangong"
  imgs=(-i "$PROJ/${STYLE_REF[1]}")
  for r in ${(s:,:)refs}; do imgs+=(-i "$PROJ/art/concept/$r.png"); done
  ( "$CODEX" exec --skip-git-repo-check -s workspace-write "${imgs[@]}" -- "$(cat art/prompts/$n.txt)" < /dev/null > "art/logs/$n.log" 2>&1
    echo "$n exit=$?" ) &
done
wait
for arg in "$@"; do n=${arg%%:*}; ls -la "art/concept/$n.png" 2>&1 | awk '{print $5, $NF}'; done
