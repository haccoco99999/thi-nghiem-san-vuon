#!/usr/bin/env bash
# run-agent.sh: chạy agent tự động, phiên này nối phiên kia, đến khi dự án xong (có file DONE.md).
# Dùng cho Ubuntu (đã thử cú pháp với bash). Mỗi phiên là một cuộc trò chuyện mới; tiến độ nằm trong
# GOAL.md, HANDOFF.md, lessons.md và git, nên phiên sau đọc lại các file đó và làm tiếp.
#
# Cách dùng, trong thư mục dự án:
#   chmod +x run-agent.sh
#   ./run-agent.sh                      # dùng Claude Code (mặc định)
#   AGENT=copilot ./run-agent.sh        # dùng GitHub Copilot CLI
# Chạy lâu mà không sợ đóng terminal hay máy ngủ:
#   tmux new -s agent
#   systemd-inhibit --what=sleep:idle --why="agent dang chay" ./run-agent.sh
#   (thoát tmux mà vẫn để chạy: Ctrl+B rồi D; xem lại: tmux attach -t agent)
# Dừng êm: tạo file STOP trong thư mục (touch STOP). Dừng ngay: Ctrl+C.
#
# Tùy chọn (đặt trước lệnh, ví dụ WAIT_MINUTES=20 ./run-agent.sh):
#   AGENT=claude|copilot   PROMPT_FILE=...   MODEL=...   EFFORT=...   MAX_RUNS=300   WAIT_MINUTES=30
#   MAX_ERRORS_IN_ROW=100  MAX_STALLS=3      MAX_CONTINUES=60 (copilot)  MAX_CREDITS= (copilot)
#   SESSION_MINUTES=0      (mặc định 0 = không giới hạn. Đặt một số, ví dụ 240, thì phiên nào chạy quá số phút đó
#                           sẽ bị dừng cùng mọi tiến trình con, rồi phiên mới bắt đầu; dùng khi nghi agent kẹt ở một lệnh không tự thoát)
#   RESUME=1               (chỉ cho copilot: phiên bị ngắt giữa chừng, vì lỗi, hết giờ hay bạn dừng script, sẽ được
#                           mở lại đúng phiên đó bằng --resume, một lần, thay vì mở phiên mới. Hãy chạy thử trước,
#                           xem hướng dẫn; nếu thử không được thì để RESUME=0 như mặc định)
#   FLEET=1                (chỉ cho copilot: thêm --fleet để Copilot chia việc cho nhiều subagent chạy song song,
#                           theo mục PARALLEL WORK AND SPEED trong docs/PROMPT.md; nhanh hơn nhưng tốn credit hơn)

set -u
cd "$(dirname "$(readlink -f "$0")")" || exit 1

AGENT="${AGENT:-claude}"
PROMPT_FILE="${PROMPT_FILE:-PROMPT-thi-nghiem-sinh-hoc.txt}"
MODEL="${MODEL:-}"
EFFORT="${EFFORT:-}"          # reasoning effort, for example max (passed as --effort)
MAX_RUNS="${MAX_RUNS:-300}"
WAIT_MINUTES="${WAIT_MINUTES:-30}"
MAX_ERRORS_IN_ROW="${MAX_ERRORS_IN_ROW:-100}"
MAX_STALLS="${MAX_STALLS:-3}"
MAX_CONTINUES="${MAX_CONTINUES:-60}"
MAX_CREDITS="${MAX_CREDITS:-}"
SESSION_MINUTES="${SESSION_MINUTES:-0}"     # 0 = no limit
RESUME="${RESUME:-0}"
FLEET="${FLEET:-0}"
STATE="logs/.last-run"        # "<session name> <running|done|interrupted>"

say() { printf '[%s] %s\n' "$(date '+%Y-%m-%d %H:%M')" "$*"; }
progress_mark() {
  local h="" c
  [ -f HANDOFF.md ] && h="$(sha1sum HANDOFF.md | cut -d' ' -f1)"
  c="$(git rev-list --count HEAD 2>/dev/null || echo 0)"
  echo "$h|$c"
}

# ---- kiểm tra trước khi chạy
case "$AGENT" in claude|copilot) ;; *) say "AGENT phải là claude hoặc copilot."; exit 1 ;; esac
for cmd in "$AGENT" node npm git python3 sha1sum timeout; do
  command -v "$cmd" >/dev/null 2>&1 || { say "Không tìm thấy lệnh $cmd. Hãy cài nó trước rồi chạy lại."; exit 1; }
done
if [ ! -f "$PROMPT_FILE" ] && [ ! -f docs/PROMPT.md ]; then say "Không thấy file $PROMPT_FILE trong thư mục này."; exit 1; fi
if [ ! -d .git ]; then git init -b main >/dev/null 2>&1 || git init >/dev/null; fi
if [ -z "$(git config user.email || true)" ]; then
  git config user.name "$AGENT (tu dong)"; git config user.email "$AGENT-agent@localhost"
  say "Git chưa có tên người commit, đã đặt tạm \"$AGENT (tu dong)\" cho riêng thư mục này."
fi
mkdir -p logs
touch .gitignore
for line in 'logs/' 'STOP'; do grep -qxF "$line" .gitignore || echo "$line" >> .gitignore; done

TASK="Read docs/PROMPT.md (if it has a section PARALLEL WORK AND SPEED, follow it: its rules win over the rules above it); if it does not exist yet, read $PROMPT_FILE and start with Phase 1. \
Then run git status and read GOAL.md, HANDOFF.md, lessons.md and docs/parallel/*.md if they exist, and continue with the unticked tasks in GOAL.md, in order, as far as you can in this session. \
This run is unattended: never ask questions and never wait for approval; follow the rule THIS RUN IS UNATTENDED in the prompt. \
After every finished task run its check, commit, and update GOAL.md, HANDOFF.md and lessons.md. \
When every task is ticked and npm run verify exits with code 0, write DONE.md."
CONTINUE_TASK="You were interrupted. Continue the unattended run exactly where it stopped: first run git status and read HANDOFF.md and docs/parallel/*.md to see what was left half done, finish or redo that task, then go on with the unticked tasks in GOAL.md. Every rule in docs/PROMPT.md still applies, including PARALLEL WORK AND SPEED if it is there. \
When every task is ticked and npm run verify exits with code 0, write DONE.md."

# one session; returns 0 when it ended without an error, 124 when it ran past SESSION_MINUTES and was stopped
# (timeout stops the agent and every process it started, such as a dev server that never exits)
# $2 = new | resume, $3 = session name (copilot with RESUME=1 only)
run_once() {
  local log="$1" mode="${2:-new}" name="${3:-}" args code
  if [ "$AGENT" = claude ]; then
    args=(-p "$TASK" --permission-mode auto --permission-prompts none --output-format stream-json --verbose)
    [ -n "$MODEL" ] && args+=(--model "$MODEL")
    [ -n "$EFFORT" ] && args+=(--effort "$EFFORT")
    timeout --kill-after=60 "${SESSION_MINUTES}m" claude "${args[@]}" >"$log" 2>&1
    code=$?
    if [ "$code" -eq 124 ] || [ "$code" -eq 137 ]; then return 124; fi
    [ "$code" -eq 0 ] || return 1
    # the last "result" message of a stream-json run says whether the run failed (for example on a usage limit)
    python3 - "$log" <<'PY'
import json, sys
last = None
with open(sys.argv[1], encoding='utf-8', errors='replace') as f:
    for line in f:
        line = line.strip()
        if not line.startswith('{'):
            continue
        try:
            obj = json.loads(line)
        except ValueError:
            continue
        if obj.get('type') == 'result':
            last = obj
sys.exit(0 if last is not None and not last.get('is_error') else 1)
PY
    return $?
  else
    if [ "$mode" = resume ]; then
      args=("--resume=$name" -p "$CONTINUE_TASK")
    else
      args=(-p "$TASK")
      [ -n "$name" ] && args+=(--name "$name")
    fi
    args+=(--autopilot --yolo --no-ask-user --max-autopilot-continues "$MAX_CONTINUES")
    [ -n "$MODEL" ] && args+=(--model "$MODEL")
    [ -n "$EFFORT" ] && args+=(--effort "$EFFORT")
    [ -n "$MAX_CREDITS" ] && args+=(--max-ai-credits "$MAX_CREDITS")
    [ "$FLEET" = 1 ] && args+=(--fleet)
    timeout --kill-after=60 "${SESSION_MINUTES}m" copilot "${args[@]}" >"$log" 2>&1
    code=$?
    if [ "$code" -eq 124 ] || [ "$code" -eq 137 ]; then return 124; fi
    return "$code"
  fi
}

if [ "$RESUME" = 1 ] && [ "$AGENT" != copilot ]; then say "RESUME=1 chỉ dùng cho copilot; bỏ qua."; RESUME=0; fi
if [ "$FLEET" = 1 ] && [ "$AGENT" != copilot ]; then say "FLEET=1 chỉ dùng cho copilot (Claude Code tự dùng subagent theo luật trong prompt); bỏ qua."; FLEET=0; fi
# a session that was running or interrupted when the script last stopped is resumed first
resume_name=""
if [ "$RESUME" = 1 ] && [ -f "$STATE" ]; then
  read -r last_name last_status < "$STATE"
  if [ -n "${last_name:-}" ] && [ "${last_status:-}" != done ]; then resume_name="$last_name"; fi
fi

stalls=0
errors=0
for ((i = 1; i <= MAX_RUNS; i++)); do
  if [ -f DONE.md ]; then say "Xong: đã có DONE.md. Hãy đọc DONE.md và mục FOR THE OWNER TO REVIEW trong HANDOFF.md."; exit 0; fi
  if [ -f STOP ]; then say "Thấy file STOP nên dừng lại. Xóa file STOP rồi chạy lại để làm tiếp."; exit 0; fi

  before="$(progress_mark)"
  log="logs/run-$(printf '%03d' "$i").log"
  mode=new; name=""
  if [ "$RESUME" = 1 ]; then
    if [ -n "$resume_name" ]; then mode=resume; name="$resume_name"; else name="thi-nghiem-run-$(date +%Y%m%d-%H%M%S)-$i"; fi
    echo "$name running" > "$STATE"
  fi
  if [ "$mode" = resume ]; then say "Phiên $i: mở lại phiên bị ngắt $name. Nhật ký: $log"
  else say "Phiên $i ($AGENT${MODEL:+, $MODEL}${EFFORT:+, effort $EFFORT}) bắt đầu. Nhật ký: $log"; fi
  run_once "$log" "$mode" "$name"
  rc=$?
  resume_name=""
  if [ "$RESUME" = 1 ]; then
    if [ "$rc" -eq 0 ]; then echo "$name done" > "$STATE"
    else
      echo "$name interrupted" > "$STATE"
      [ "$mode" = new ] && resume_name="$name"     # resume a session at most once; if that fails too, start fresh
    fi
  fi
  if [ "$rc" -eq 124 ]; then
    say "Phiên $i chạy quá $SESSION_MINUTES phút nên đã bị dừng (có thể kẹt ở một lệnh không tự thoát)."
  elif [ "$rc" -ne 0 ]; then
    errors=$((errors + 1))
    if [ "$errors" -ge "$MAX_ERRORS_IN_ROW" ]; then say "Lỗi $errors lần liên tiếp, dừng hẳn. Xem $log."; exit 1; fi
    say "Phiên $i dừng vì lỗi hoặc hết lượt dùng. Chờ $WAIT_MINUTES phút rồi làm tiếp."
    sleep $((WAIT_MINUTES * 60))
    continue
  fi
  errors=0
  if [ -f DONE.md ]; then say "Xong: đã có DONE.md. Hãy đọc DONE.md và mục FOR THE OWNER TO REVIEW trong HANDOFF.md."; exit 0; fi

  if [ "$(progress_mark)" = "$before" ]; then
    stalls=$((stalls + 1))
    say "Phiên $i không có tiến triển ($stalls/$MAX_STALLS)."
    if [ "$stalls" -ge "$MAX_STALLS" ]; then say "Dừng vì nhiều phiên liền không tiến triển. Xem HANDOFF.md và nhật ký trong logs."; exit 1; fi
    sleep $((WAIT_MINUTES * 60))
  else
    stalls=0
    say "Phiên $i xong, có tiến triển."
  fi
done
say "Đã chạy đủ $MAX_RUNS phiên mà chưa có DONE.md. Xem HANDOFF.md."