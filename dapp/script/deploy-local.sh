#!/usr/bin/env bash
# Deploys Blockbin to a local anvil node and points the webapp's dev server at it.
#
# Usage:
#   anvil                          # in another terminal
#   ./dapp/script/deploy-local.sh
set -euo pipefail

cd "$(dirname "$0")/.."

RPC_URL="http://127.0.0.1:8545"
# anvil's first default account. Its accounts are unlocked, so no key is needed.
DEPLOYER="0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266"
ENV_FILE="../webapp/.env.development.local"

if ! cast chain-id --rpc-url "$RPC_URL" >/dev/null 2>&1; then
  echo "No node at $RPC_URL. Start one with: anvil" >&2
  exit 1
fi

ADDRESS=$(forge create contracts/Blockbin.sol:Blockbin \
  --rpc-url "$RPC_URL" --unlocked --from "$DEPLOYER" --broadcast --json | jq -r .deployedTo)

cat > "$ENV_FILE" <<EOF
# Written by dapp/script/deploy-local.sh. Overrides .env for \`npm start\` only.
REACT_APP_CONTRACT_ADDRESS='$ADDRESS'
REACT_APP_CONTRACT_NETWORK='private'
EOF

echo "Blockbin deployed at $ADDRESS"
echo "Wrote $(cd "$(dirname "$ENV_FILE")" && pwd)/$(basename "$ENV_FILE")"
