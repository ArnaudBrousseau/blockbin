import { useEffect, useState } from 'react';
import {
  CONTRACT_ADDRESS,
  CONTRACT_NETWORK,
  getEtherscanURL,
  getWalletClient,
  hasWallet,
  networkName,
} from '../util/ethereum';

export default function MetamaskStatus() {
  const [walletNetwork, setWalletNetwork] = useState('Fetching...');
  const walletDetected = hasWallet();
  const contractURL = getEtherscanURL(CONTRACT_ADDRESS, CONTRACT_NETWORK, 'address');

  useEffect(() => {
    if (!walletDetected) return;

    getWalletClient()
      .getChainId()
      .then((chainId) => setWalletNetwork(networkName(chainId)))
      .catch(() => setWalletNetwork('unknown'));

    const onChainChanged = (chainIdHex) => setWalletNetwork(networkName(Number(chainIdHex)));
    window.ethereum.on?.('chainChanged', onChainChanged);
    return () => window.ethereum.removeListener?.('chainChanged', onChainChanged);
  }, [walletDetected]);

  if (!walletDetected) {
    return (
      <p className="metamask-status error">
        No Ethereum provider detected. Have you installed <a href="https://metamask.io/">Metamask?</a>
      </p>
    );
  }

  return (
    <p className="metamask-status">
      Smart contract deployed at{' '}
      <a href={contractURL} target="_blank" rel="noopener noreferrer">
        {CONTRACT_ADDRESS.substring(0, 10)}
      </a>{' '}
      (<strong>{CONTRACT_NETWORK}</strong>) — Metamask connected to <strong>{walletNetwork}</strong>.
    </p>
  );
}
