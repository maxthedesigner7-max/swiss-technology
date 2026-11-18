#!/usr/bin/env bash
# Copies the server's nightly backups (database dumps and photo archives) to
# this computer, so a copy survives if the hosting account is lost. Only new
# files are downloaded; copies older than 60 days are removed here.
#
#   deploy/cpanel/pull-backups.sh [destination]   # default ~/SwissTechnology-backups
#
# Uses the same SSH access as deploys (port 2222). The files hold customer
# details: keep the destination on an encrypted disk.
set -euo pipefail

DEST="${1:-$HOME/SwissTechnology-backups}"
SERVER="swissp14@23.235.219.244"

mkdir -p "$DEST"
chmod 700 "$DEST"
rsync -a --ignore-existing --info=NAME -e "ssh -p 2222" "$SERVER:swisstech/backups/" "$DEST/"
find "$DEST" -type f -mtime +60 -delete
echo "Backups in $DEST:"
ls -lh "$DEST" | tail -n +2 | tail -5
