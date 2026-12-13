import { useState } from 'react';
import { useNavigate } from 'react-router';

function isValidHash(str) {
  return /^0x[0-9abcdef]{64}$/.test(str);
}

export default function ShowCubeForm() {
  const [value, setValue] = useState('0x...');
  const navigate = useNavigate();

  function handleSubmit(e) {
    e.preventDefault();
    navigate('/cube/' + value);
  }

  return (
    <form className="header-form" onSubmit={handleSubmit}>
      <label>
        Hash
        <input
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          name="sha"
          className="header-input"
        />
      </label>
      <button className="header-submit-button" disabled={!isValidHash(value)}>
        Show
      </button>
    </form>
  );
}
