import {
  createPublicClient,
  createWalletClient,
  custom,
  http,
  parseAbi,
} from 'viem';
import { foundry, mainnet, sepolia } from 'viem/chains';

export const CONTRACT_ADDRESS = import.meta.env.REACT_APP_CONTRACT_ADDRESS;

// 'main', 'sepolia' or 'private' (a local anvil node on http://127.0.0.1:8545).
export const CONTRACT_NETWORK = import.meta.env.REACT_APP_CONTRACT_NETWORK;

const RPC_ENDPOINT = import.meta.env.REACT_APP_INFURA_ENDPOINT;

// Only the two functions the webapp calls. The deployed contract is immutable,
// so this never needs to change.
export const BLOCKBIN_ABI = parseAbi([
  'function readCube(bytes32 hash) view returns (bytes)',
  'function dumpCube(bytes data, bytes32 hash) returns (bool success)',
]);

const CHAINS = {
  main: mainnet,
  sepolia: sepolia,
  private: foundry,
};

const NETWORK_NAMES = {
  1: 'main',
  11155111: 'sepolia',
  31337: 'private',
};

export const contractChain = CHAINS[CONTRACT_NETWORK];
if (!contractChain) {
  throw new Error('Unsupported REACT_APP_CONTRACT_NETWORK: ' + CONTRACT_NETWORK);
}

let publicClient;

/**
 * Client used for all reads. It always talks to the network the contract lives
 * on (via the configured RPC endpoint), regardless of which network the
 * user's wallet is connected to.
 */
export function getPublicClient() {
  if (!publicClient) {
    publicClient = createPublicClient({
      chain: contractChain,
      // Falls back to the chain's default public RPC when no endpoint is set.
      transport: http(RPC_ENDPOINT || undefined),
    });
  }
  return publicClient;
}

export function hasWallet() {
  return typeof window !== 'undefined' && Boolean(window.ethereum);
}

export function getWalletClient() {
  if (!hasWallet()) {
    throw new Error('No Ethereum provider detected');
  }
  return createWalletClient({
    chain: contractChain,
    transport: custom(window.ethereum),
  });
}

export function networkName(chainId) {
  return NETWORK_NAMES[chainId] || 'chain ' + chainId;
}

/**
 * hash is in the form '0x....'. Resolves to the cube bytes as a hex string,
 * or '0x' if there is no cube stored under that hash.
 */
export function readCube(hash) {
  return getPublicClient().readContract({
    address: CONTRACT_ADDRESS,
    abi: BLOCKBIN_ABI,
    functionName: 'readCube',
    args: [hash],
  });
}

/**
 * contractNetwork can be "main" for main network or "sepolia" for the Sepolia
 * test network; anything else has no Etherscan page.
 */
export function getEtherscanURL(hashOrAddress, contractNetwork, type) {
  let typePathParam;
  if (type === 'transaction') {
    typePathParam = 'tx';
  } else if (type === 'address') {
    typePathParam = 'address';
  } else {
    throw new Error('Unsupported type: ' + type + '. Expected "transaction" or "address"');
  }

  switch (contractNetwork) {
    case 'sepolia':
      return 'https://sepolia.etherscan.io/' + typePathParam + '/' + hashOrAddress;
    case 'main':
      return 'https://etherscan.io/' + typePathParam + '/' + hashOrAddress;
    default:
      return '#';
  }
}
