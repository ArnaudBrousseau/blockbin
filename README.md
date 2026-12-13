# Blockbin [![CI](https://github.com/ArnaudBrousseau/blockbin/actions/workflows/ci.yml/badge.svg)](https://github.com/ArnaudBrousseau/blockbin/actions/workflows/ci.yml)

* *Blockbin*: a website to let anybody store content in the Ethereum blockchain. It's a Paste*bin*-like app hosted on the Ethereum *block*chain. Hence "blockbin".
* *Cube*: a blob stored via Blockbin on the Ethereum blockchain

---

## Hacking locally

### Requirements

* Node 22.12+ (the repo's `.nvmrc` pins the version: run `nvm use`)
* [Foundry](https://getfoundry.sh/) (`brew install foundry`) for the smart contract
* On Apple Silicon Macs: Rosetta (`softwareupdate --install-rosetta --agree-to-license`).
  The contract is pinned to solc 0.4.15, which only ships as an Intel binary.

### Smart contract development

The contract lives in `dapp/contracts/Blockbin.sol`. It is compiled with solc
0.4.15 and the optimizer on (the exact settings of the mainnet deployment, see
`dapp/foundry.toml`; `forge test` checks the bytecode still matches);
tests are written in modern Solidity and talk to it through
`dapp/contracts/IBlockbin.sol`.

    $ cd dapp
    $ forge build
    $ forge test

To run a local chain and point the webapp at it:

    $ anvil                          # in its own terminal; prints funded test accounts
    $ ./dapp/script/deploy-local.sh  # deploys Blockbin, writes webapp/.env.development.local
    $ npm start --prefix=webapp

In MetaMask, add a network with RPC URL `http://127.0.0.1:8545` and chain ID
`31337`, then import one of the private keys anvil printed. Delete
`webapp/.env.development.local` to point the dev server back at mainnet.

To call the contract by hand:

    $ cast call <address> "readCube(bytes32)(bytes)" <hash> --rpc-url local
    $ cast send <address> "dumpCube(bytes,bytes32)" 0x6f6820686169 $(cast keccak 0x6f6820686169) \
        --rpc-url local --unlocked --from 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266

### Webapp development

The webapp code lives in `webapp/`. We use React, so any general React tips
should apply here as well.

To install the webapp dependencies:

    $ npm install --prefix=webapp

To run a local version of the webapp:

    $ npm start --prefix=webapp

To debug problems with the production bundle:

    $ npm run build --prefix=webapp
    $ npm run preview --prefix=webapp

The webapp is built with [Vite](https://vite.dev/) and talks to the contract
with [viem](https://viem.sh/). Configuration lives in `webapp/.env`.

---

## Testing

    $ cd dapp && forge test
    $ npm test --prefix=webapp

Both run in GitHub Actions on every push and pull request (`.github/workflows/ci.yml`).

---

## Deployments

| Network | Address | Status |
| --- | --- | --- |
| Mainnet | [`0x73a0adfd90400d0aa4f0d125fdb9f24c3c5b68fd`](https://etherscan.io/address/0x73a0adfd90400d0aa4f0d125fdb9f24c3c5b68fd) | Live, used by blockbin.io |
| Ropsten | `0x7bacaef78caa4ba6a6f9d1c6ee313e00db135a4d` | Ropsten was shut down in 2022 |

The mainnet admin (allowed to call `forceEmpty`) is
`0x648d3d0438b1e4c7eb641f67e38ca86cf975ca8e`.

To check that `Blockbin.sol` in this repo is exactly what runs on mainnet
(ignoring the trailing metadata hash, which depends on file paths):

    $ cd dapp
    $ export MAINNET_RPC_URL=<any mainnet JSON-RPC endpoint>
    $ strip() { sed -E 's/a165627a7a72305820[0-9a-f]{64}0029$//'; }
    $ diff <(forge inspect Blockbin deployedBytecode | strip) \
           <(cast code 0x73a0adfd90400d0aa4f0d125fdb9f24c3c5b68fd --rpc-url mainnet | strip) \
        && echo "bytecode matches"

### Admin key

Keep the admin key in Foundry's encrypted keystore rather than in a plaintext
`.env` file:

    $ cast wallet import blockbin-admin --interactive   # paste the private key
    $ cast wallet address --account blockbin-admin       # should print the admin address above

Admin operations then prompt for the keystore password:

    $ cast send 0x73a0adfd90400d0aa4f0d125fdb9f24c3c5b68fd "forceEmpty(bytes32)" <hash> \
        --account blockbin-admin --rpc-url mainnet

### Webapp

Run `./bin/deploy-webapp`

### Smart contract

The deployed contract is immutable, so there is normally no reason to redeploy.
To deploy a new instance (try Sepolia first, with `SEPOLIA_RPC_URL` set):

    $ cd dapp
    $ forge create contracts/Blockbin.sol:Blockbin --account blockbin-admin --rpc-url sepolia --broadcast

Then update `REACT_APP_CONTRACT_ADDRESS` and `REACT_APP_CONTRACT_NETWORK` in `webapp/.env`.

---

## Contributing

We're open and friendly! Check out [blockbin/issues](https://github.com/ArnaudBrousseau/blockbin/issues) and make a pull request!
