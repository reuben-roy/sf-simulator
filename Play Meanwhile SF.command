#!/bin/zsh
set -eu
cd "${0:A:h}"
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
url="http://127.0.0.1:4173/"
if ! command -v node >/dev/null || [[ ! -f dist/web/index.html ]]; then
  if [[ -f dist/index.html ]]; then
    open dist/index.html
  else
    open index.html
  fi
  exit
fi
game_ready() {
  curl --silent --fail --max-time 2 "$url" | grep -q '<title>Meanwhile, SF'
}
if game_ready; then
  open "$url"
  exit
fi
PORT=4173 node tools/serve.mjs &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
for attempt in {1..50}; do
  if ! kill -0 "$pid" 2>/dev/null; then
    echo "Could not start the game on port 4173."
    exit 1
  fi
  if game_ready; then
    open "$url"
    wait "$pid"
    exit
  fi
  sleep 0.1
done
echo "The game did not start. Run npm run build in the project folder."
exit 1
