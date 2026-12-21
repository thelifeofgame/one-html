#!/usr/bin/env bash
# One-time setup so the openbot account can restart two site services.
# Run once: sudo bash scripts/install-openbot-restart.sh
set -euo pipefail

if [ "$(id -u)" -ne 0 ]; then
  echo "用 sudo 跑这一次就行：sudo bash scripts/install-openbot-restart.sh" >&2
  exit 1
fi

install -d -o root -g root -m 755 /usr/local/sbin
cat > /usr/local/sbin/restart-ubuntu-site << 'EOF'
#!/bin/bash
set -euo pipefail
export XDG_RUNTIME_DIR=/run/user/1000
export DBUS_SESSION_BUS_ADDRESS=unix:path=/run/user/1000/bus
case "${1:-}" in
  onehtml|tokencost-wrapped) ;;
  *)
    echo "只接受 onehtml 或 tokencost-wrapped" >&2
    exit 2
    ;;
esac
exec systemctl --user restart "$1.service"
EOF
chown root:root /usr/local/sbin/restart-ubuntu-site
chmod 755 /usr/local/sbin/restart-ubuntu-site

tmp=$(mktemp)
cat > "$tmp" << 'EOF'
openbot ALL=(ubuntu) NOPASSWD: /usr/local/sbin/restart-ubuntu-site onehtml, /usr/local/sbin/restart-ubuntu-site tokencost-wrapped
EOF
visudo -cf "$tmp"
install -o root -g root -m 440 "$tmp" /etc/sudoers.d/openbot-site-restart
rm -f "$tmp"

runuser -u ubuntu -- /usr/local/sbin/restart-ubuntu-site onehtml
echo "已装好。OneHTML 已重启。以后不用再手动重启。"
