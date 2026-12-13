import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { hexToString, keccak256 } from 'viem';
import { readCube } from '../util/ethereum';

export default function Cube() {
  const { cubeId: hash } = useParams();
  const [content, setContent] = useState('Retrieving...');
  const [contentText, setContentText] = useState('Retrieving...');
  const [error, setError] = useState('');
  const [hashMismatch, setHashMismatch] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setContent('Retrieving...');
    setContentText('Retrieving...');
    setError('');
    setHashMismatch(false);

    readCube(hash)
      .then((result) => {
        if (cancelled) return;
        if (result && result !== '0x') {
          setContent(result);
          setContentText(hexToString(result));
          // The contract stores data under whatever hash the sender chooses, so
          // anyone can claim a hash before its real content is stored.
          setHashMismatch(keccak256(result) !== hash.toLowerCase());
        } else {
          setContent('Empty!');
          setContentText('Empty!');
          setError("This cube does not exist. Maybe it's still being mined?");
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setContent('Error while fetching this cube');
        setContentText('Error while fetching this cube');
        setError(err.shortMessage || err.message || String(err));
      });

    return () => {
      cancelled = true;
    };
  }, [hash]);

  return (
    <div className="app-pagecontainer">
      <h3 className="app-title nerdy">@{hash}</h3>
      {hashMismatch && (
        <div className="cube-display-error">
          Warning: this content does not match the cube's hash. Someone stored
          different content under this hash, so this is not the content the
          link was created for.
        </div>
      )}
      <div className="cube-display nerdy">
        <span className="cube-display-codec faded">Bytes</span>
        {content}
      </div>
      <div className="cube-display nerdy">
        <span className="cube-display-codec faded">ASCII</span>
        {contentText}
      </div>
      {error && <div className="cube-display-error">{error}</div>}
    </div>
  );
}
