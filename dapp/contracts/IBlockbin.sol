// SPDX-License-Identifier: Unlicense
pragma solidity ^0.8.13;

/// ABI of the deployed Blockbin contract (Blockbin.sol, solc 0.4.15), for use
/// from modern Solidity in tests and scripts.
interface IBlockbin {
    function dumpCube(bytes calldata data, bytes32 hash) external returns (bool success);
    function readCube(bytes32 hash) external view returns (bytes memory);
    function softDelete(bytes32 hash) external returns (bool success);
    function softUndelete(bytes32 hash) external returns (bool success);
    function empty(bytes32 hash) external returns (bool success);
    function forceEmpty(bytes32 hash) external returns (bool success);
}
