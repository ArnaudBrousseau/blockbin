import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { vi } from 'vitest';
import { keccak256, toHex } from 'viem';
import App from './App';
import { readCube } from './util/ethereum';

vi.mock('./util/ethereum', async (importOriginal) => ({
  ...(await importOriginal()),
  readCube: vi.fn(),
}));

const HASH = '0x' + 'ab'.repeat(32);

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>
  );
}

it('renders the home page without a wallet', () => {
  renderAt('/');
  expect(screen.getByText('New Cube')).toBeInTheDocument();
  expect(screen.getByText(/No Ethereum provider detected/)).toBeInTheDocument();
});

it('renders cube content as text, not HTML', async () => {
  // "<b>hi</b>" as hex
  readCube.mockResolvedValue('0x3c623e68693c2f623e');
  renderAt('/cube/' + HASH);
  expect(await screen.findByText('<b>hi</b>')).toBeInTheDocument();
  expect(readCube).toHaveBeenCalledWith(HASH);
});

it('shows no warning when content matches its hash', async () => {
  const content = toHex('oh hai');
  readCube.mockResolvedValue(content);
  renderAt('/cube/' + keccak256(content));
  expect(await screen.findByText('oh hai')).toBeInTheDocument();
  expect(screen.queryByText(/does not match the cube's hash/)).not.toBeInTheDocument();
});

it('warns when content does not match its hash', async () => {
  readCube.mockResolvedValue(toHex('not what you linked to'));
  renderAt('/cube/' + keccak256(toHex('oh hai')));
  expect(await screen.findByText('not what you linked to')).toBeInTheDocument();
  expect(screen.getByText(/does not match the cube's hash/)).toBeInTheDocument();
});

it('reports missing cubes', async () => {
  readCube.mockResolvedValue('0x');
  renderAt('/cube/' + HASH);
  expect(await screen.findByText(/This cube does not exist/)).toBeInTheDocument();
});

it('renders a 404 for unknown routes', () => {
  renderAt('/nope');
  expect(screen.getByText(/NOT FOUND/)).toBeInTheDocument();
});
