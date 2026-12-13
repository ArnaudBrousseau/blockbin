import { useEffect, useState } from 'react';
import { formatEther, formatGwei, keccak256, toHex } from 'viem';
import {
  BLOCKBIN_ABI,
  CONTRACT_ADDRESS,
  CONTRACT_NETWORK,
  getEtherscanURL,
  getPublicClient,
  getWalletClient,
  hasWallet,
} from '../util/ethereum';

const ETH_PRICE_URL = 'https://api.coinbase.com/v2/prices/ETH-USD/spot';

const formatNumber = (n) => n.toLocaleString('en-US', { maximumSignificantDigits: 6 });

function errorMessage(err) {
  return err?.shortMessage || err?.message || String(err);
}

function WarningBanner({ errors }) {
  if (!errors.length) {
    return null;
  }
  return (
    <div className="warning">
      <ul>
        {errors.map((error, index) => (
          <li key={index}>{error}</li>
        ))}
      </ul>
    </div>
  );
}

function SuccessBanner({ cubeHash, transactionHash }) {
  const cubeURL = '/cube/' + cubeHash;
  const transactionURL = getEtherscanURL(transactionHash, CONTRACT_NETWORK, 'transaction');
  return (
    <div className="success">
      Transaction sent! <br />(
      <a target="_blank" rel="noopener noreferrer" href={transactionURL}>
        {transactionHash}
      </a>
      )
      <hr />
      Cube permalink <strong>(save it somewhere!)</strong>: <br />
      <span className="ellipsis">
        &rarr;{' '}
        <a target="_blank" rel="noopener noreferrer" href={cubeURL}>
          {window.location.host}
          {cubeURL}
        </a>
      </span>
      <br />
      <small>
        Note: this link will work once the transaction gets mined into an Ethereum block. This
        operation can take several minutes, and Metamask should notify you when it completes. You
        can view{' '}
        <a href={transactionURL} target="_blank" rel="noopener noreferrer">
          your transaction on Etherscan
        </a>{' '}
        for more information.
      </small>
    </div>
  );
}

export default function NewCubeForm() {
  const walletDetected = hasWallet();
  const [content, setContent] = useState('');
  const [estimate, setEstimate] = useState(null);
  const [gasPrice, setGasPrice] = useState(null);
  const [ethPrice, setEthPrice] = useState(null);
  const [success, setSuccess] = useState(null);
  const [errors, setErrors] = useState([]);

  const addError = (msg) => setErrors((prev) => (prev.includes(msg) ? prev : [...prev, msg]));

  // Cube bytes are the UTF-8 encoding of the content (identical to ASCII for
  // ASCII input), keyed by their keccak256 hash.
  const cubeBytes = content.length ? toHex(content) : null;
  const contentHash = cubeBytes ? keccak256(cubeBytes) : null;
  const gasLimit = estimate !== null ? estimate * 2n : null;
  const hasContent = content.length > 0;

  // Gas price and ETH price only need to be fetched once.
  useEffect(() => {
    if (!walletDetected || !hasContent || (gasPrice !== null && ethPrice !== null)) return;

    getPublicClient()
      .getGasPrice()
      .then(setGasPrice)
      .catch((err) => addError('Not able to estimate gasPrice! error msg: ' + errorMessage(err)));

    fetch(ETH_PRICE_URL)
      .then((response) => response.json())
      .then((json) => setEthPrice(Number(json.data.amount)))
      .catch((err) => addError('Could not get ETH price: ' + errorMessage(err)));
  }, [walletDetected, hasContent, gasPrice, ethPrice]);

  // Re-estimate gas whenever the content changes (debounced).
  useEffect(() => {
    setEstimate(null);
    if (!walletDetected || !cubeBytes) return;

    let cancelled = false;
    const timer = setTimeout(() => {
      getPublicClient()
        .estimateContractGas({
          address: CONTRACT_ADDRESS,
          abi: BLOCKBIN_ABI,
          functionName: 'dumpCube',
          args: [cubeBytes, contentHash],
        })
        .then((result) => !cancelled && setEstimate(result))
        .catch((err) => !cancelled && addError('Not able to estimate gas. error msg: ' + errorMessage(err)));
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [walletDetected, cubeBytes, contentHash]);

  async function handleSubmit(event) {
    event.preventDefault();
    try {
      const walletClient = getWalletClient();
      const [account] = await walletClient.requestAddresses();
      // writeContract refuses to send if the wallet is on a different network
      // than the contract.
      const transactionHash = await walletClient.writeContract({
        account,
        address: CONTRACT_ADDRESS,
        abi: BLOCKBIN_ABI,
        functionName: 'dumpCube',
        args: [cubeBytes, contentHash],
        gas: gasLimit,
      });
      setSuccess({ cubeHash: contentHash, transactionHash });
    } catch (err) {
      addError('Error in processing your transaction: ' + errorMessage(err));
    }
  }

  let cubeInfo = null;
  if (hasContent && walletDetected && gasLimit !== null && gasPrice !== null && ethPrice !== null) {
    const totalEstimateETH = Number(formatEther(gasPrice * gasLimit));
    const totalEstimateUSD = totalEstimateETH * ethPrice;

    cubeInfo = (
      <div>
        <h4 className="cube-info nerdy faded">Hash: {contentHash}</h4>
        <h4 className="cube-info nerdy faded">Length: {(cubeBytes.length - 2) / 2} bytes</h4>
        <h4 className="cube-info nerdy faded">
          Gas limit: {gasLimit.toLocaleString('en-US')} (twice the estimate of {estimate.toString()})
        </h4>
        <h4 className="cube-info nerdy faded">Gas price: {formatGwei(gasPrice)} Gwei</h4>
        <h4 className="cube-info nerdy faded">
          Max Total: {formatNumber(totalEstimateETH)} ETH (approx. {formatNumber(totalEstimateUSD)} USD)
        </h4>
        <button className="submit-button">Mine to blockchain</button>
      </div>
    );
  }

  let textarea;
  if (walletDetected) {
    textarea = (
      <textarea
        className="new-cube-textarea nerdy"
        onChange={(e) => setContent(e.target.value)}
        value={content}
        rows={10}
      />
    );
  } else {
    textarea = (
      <div className="cube-display-error">
        Persisting content to the blockchain requires the use of Metamask to fuel the transaction
        with some ethereum. Go to <a href="https://metamask.io/">Metamask.io</a> to install it then
        refresh this page.
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit}>
      {success && <SuccessBanner {...success} />}
      <WarningBanner errors={errors} />

      <h3 className="app-title app-title-bigger">
        New Cube
        <div className="codec-select">
          <label htmlFor="codec">Encoding</label>
          <select id="codec">
            <option value="ascii">ASCII</option>
          </select>
        </div>
      </h3>
      {textarea}
      {cubeInfo}
    </form>
  );
}
